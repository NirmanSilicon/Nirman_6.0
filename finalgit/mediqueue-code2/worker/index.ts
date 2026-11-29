import { Hono } from 'hono'

import { resolveSession } from './auth'
import { ensureSchema } from './db/schema-init'
import { ensureSeed } from './db/seed'
import type { AppEnv, Env } from './env'
import { ApiError } from './lib/http'
import account from './routes/account'
import care from './routes/care'
import credentialRoutes from './routes/credentials'
import doctorRoutes from './routes/doctor'
import patientRoutes from './routes/patient'

const app = new Hono<AppEnv>()

app.use('/api/*', async (c, next) => {
  // Personalized responses must never be cached by a shared cache.
  c.header('Cache-Control', 'private, no-store')
  const session = await resolveSession(c.req.raw, c.env)
  c.set('user', session?.user ?? null)
  c.set('authMethod', session?.method ?? null)
  await next()
})

app.get('/api/health', async (c) => {
  const row = await c.env.DB.prepare('select 1 as ok').first<{ ok: number }>()
  return c.json({
    ok: row?.ok === 1,
    service: 'mediqueue-api',
    time: new Date().toISOString(),
  })
})

app.use('/api/*', async (c, next) => {
  await ensureSchema(c.env)
  await ensureSeed(c.env)
  await next()
})

app.route('/api', account)
app.route('/api', credentialRoutes)
app.route('/api', care)
app.route('/api', patientRoutes)
app.route('/api', doctorRoutes)

// The old single sign-on endpoints are intentionally gone. A direct visit must
// not fall through to the SPA and look like a working callback.
app.all('/auth/freebuff/*', (c) =>
  c.json(
    { error: { code: 'not_found', message: 'Freebuff sign-in is not available on MediQueue.' } },
    404,
  ),
)

app.notFound((c) => {
  if (c.env.ASSETS) return c.env.ASSETS.fetch(c.req.raw)
  return c.json({ error: { code: 'not_found', message: 'Route not found' } }, 404)
})

app.onError((error, c) => {
  if (error instanceof ApiError) {
    return new Response(
      JSON.stringify({ error: { code: error.code, message: error.message } }),
      { status: error.status, headers: { 'content-type': 'application/json' } },
    )
  }
  const cause = (error as { cause?: unknown }).cause
  console.error(
    'Unhandled API error:',
    error instanceof Error ? error.message : error,
    cause instanceof Error ? cause.message : cause,
  )
  return new Response(
    JSON.stringify({
      error: { code: 'internal_error', message: 'Something went wrong. Please try again.' },
    }),
    { status: 500, headers: { 'content-type': 'application/json' } },
  )
})

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return app.fetch(request, env, ctx)
  },
}
