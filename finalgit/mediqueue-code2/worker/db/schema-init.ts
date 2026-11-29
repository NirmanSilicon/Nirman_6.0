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

/**
 * One-off data fixes, applied at most once per database and recorded in the
 * same marker table as the schema version.
 *
 * Retired test clinics: two clinics were created by doctor self-registration
 * during QA of the booking flow — "Kalinga Test Clinic 1795880155" and
 * "UI Flow Clinic 1795898029921". Each holds exactly one self-registered test
 * doctor profile and no real patients. The directory already hides a clinic
 * whose doctors are all deactivated, so archiving those two profiles removes
 * the clinics from every listing while the hospital rows, the doctor accounts,
 * their appointments and queue history all stay in place. Nothing is deleted,
 * and the statement is restricted to the exact ids and names captured from the
 * live database, so no registered clinic can be matched by accident.
 */
const DATA_FIXES: Array<{ version: string; statements: string[] }> = [
  {
    version: 'data-retire-test-clinics-2026-11-28',
    statements: [
      `UPDATE doctor_profiles
          SET archived_at = COALESCE(archived_at, unixepoch())
        WHERE id = 'doc-5f98f421-b78'
          AND hospital_id = 'clinic-ca83f004-a98'
          AND name = 'Dr. Test Panda 1795880155'`,
      `UPDATE doctor_profiles
          SET archived_at = COALESCE(archived_at, unixepoch())
        WHERE id = 'doc-8eac96a0-55a'
          AND hospital_id = 'clinic-b1605842-0b9'
          AND name = 'Dr. UI Flow 1795898029921'`,
    ],
  },
  {
    // Five QA bookings made by throwaway test patients against Dr. Ankit Patra
    // on 2026-11-30 (tokens 7-11: 09:15 cancelled, then 09:30, 09:45, 10:00 and
    // 10:15 scheduled). Each id is pinned together with its doctor, date, token
    // and the test name, so no real booking can match. Queue notifications for
    // these rows are removed first in case foreign-key cascades are off.
    version: 'data-remove-test-queue-entries-2026-11-28',
    statements: [
      `DELETE FROM queue_notifications
        WHERE appointment_id IN (
          '4ddf6412-5549-4d22-8502-2ac328dfa6d8',
          '811cdd61-3b72-407a-a16d-dc2d11c0dcf1',
          '82ac135b-aad3-4f32-a5d5-1f9d495de672',
          '8f953eb6-d8ea-44b1-9a93-24d9ae378886',
          '88787e1e-0664-45b1-8f07-487d5308abf2'
        )`,
      `DELETE FROM appointments
        WHERE doctor_id = 'doc-dbd8cbfa-576'
          AND appointment_date = '2026-11-30'
          AND patient_name = 'Test Patient'
          AND id IN (
            '4ddf6412-5549-4d22-8502-2ac328dfa6d8',
            '811cdd61-3b72-407a-a16d-dc2d11c0dcf1',
            '82ac135b-aad3-4f32-a5d5-1f9d495de672',
            '8f953eb6-d8ea-44b1-9a93-24d9ae378886',
            '88787e1e-0664-45b1-8f07-487d5308abf2'
          )`,
    ],
  },
  {
    // Probe bookings created while confirming that token numbering resumes at 7
    // after the QA rows above were removed (tokens 7-11 on 2026-11-30). Removing
    // them leaves the queue exactly as a genuine patient would see it, with the
    // next booking still receiving token 7.
    version: 'data-remove-token-probe-bookings-2026-11-28',
    statements: [
      `DELETE FROM queue_notifications
        WHERE appointment_id IN (
          '274087f5-fe87-401b-b344-337d75e144de',
          '805c25f8-85a9-4e9d-a049-26ab59f74f9e',
          '67014758-9838-4769-9c80-58b54a91421a',
          'ebf8347c-33b3-4e89-a4ca-6dcbf5389612',
          '330081ab-63d0-49c6-974e-a7dcf93f75b5'
        )`,
      `DELETE FROM appointments
        WHERE doctor_id = 'doc-dbd8cbfa-576'
          AND appointment_date = '2026-11-30'
          AND id IN (
            '274087f5-fe87-401b-b344-337d75e144de',
            '805c25f8-85a9-4e9d-a049-26ab59f74f9e',
            '67014758-9838-4769-9c80-58b54a91421a',
            'ebf8347c-33b3-4e89-a4ca-6dcbf5389612',
            '330081ab-63d0-49c6-974e-a7dcf93f75b5'
          )`,
    ],
  },
]

async function runDataFixes(env: Env): Promise<void> {
  for (const fix of DATA_FIXES) {
    const done = await env.DB.prepare(
      'SELECT version FROM _mediqueue_migrations WHERE version = ?',
    )
      .bind(fix.version)
      .first()
    if (done) continue

    for (const statement of fix.statements) {
      await env.DB.prepare(statement).run()
    }

    await env.DB.prepare(
      'INSERT INTO _mediqueue_migrations (version) VALUES (?) ON CONFLICT DO NOTHING',
    )
      .bind(fix.version)
      .run()
  }
}

async function runMigrations(env: Env): Promise<void> {
  await env.DB.prepare(
    'CREATE TABLE IF NOT EXISTS _mediqueue_migrations (version text PRIMARY KEY NOT NULL, applied_at integer DEFAULT (unixepoch()) NOT NULL)',
  ).run()

  await runDataFixes(env)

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
