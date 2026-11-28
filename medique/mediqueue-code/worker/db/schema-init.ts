import type { Env } from '../env'
import { MIGRATION_STATEMENTS, SCHEMA_VERSION } from './ddl.generated'

/**
 * Lazy, idempotent schema bootstrap.
 *
 * Local development applies `migrations/` with wrangler, but the Sites-managed
 * D1 database has no CLI path from this project, so the Worker applies the same
 * generated DDL before it serves data. Every statement is `IF NOT EXISTS` and
 * the version row uses `ON CONFLICT DO NOTHING`, so concurrent isolates are
 * safe and repeat requests do no work beyond the version lookup.
 */
let schemaPromise: Promise<void> | null = null

export function ensureSchema(env: Env): Promise<void> {
  schemaPromise ??= runMigrations(env).catch((error) => {
    schemaPromise = null
    throw error
  })
  return schemaPromise
}

async function runMigrations(env: Env): Promise<void> {
  await env.DB.prepare(
    'CREATE TABLE IF NOT EXISTS _mediqueue_migrations (version text PRIMARY KEY NOT NULL, applied_at integer DEFAULT (unixepoch()) NOT NULL)',
  ).run()

  const applied = await env.DB.prepare(
    'SELECT version FROM _mediqueue_migrations WHERE version = ?',
  )
    .bind(SCHEMA_VERSION)
    .first()

  if (applied) return

  // Statements are idempotent by construction, except `ALTER TABLE ... ADD
  // COLUMN`, which SQLite cannot express as IF NOT EXISTS. Re-running those on
  // a database that already has the column is expected, so it is skipped.
  for (const statement of MIGRATION_STATEMENTS) {
    try {
      await env.DB.prepare(statement).run()
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (/duplicate column name/i.test(message)) continue
      throw error
    }
  }

  await env.DB.prepare(
    'INSERT INTO _mediqueue_migrations (version) VALUES (?) ON CONFLICT DO NOTHING',
  )
    .bind(SCHEMA_VERSION)
    .run()
}
