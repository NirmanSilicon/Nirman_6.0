// Talks to server/index.js. If the server is not running (e.g. static hosting), `ServerDown` is thrown
// and the app keeps working in guest mode with data stored on the device.
import type { User, UserData } from '../types'

export class ServerDown extends Error {}
export class ApiError extends Error { status = 0 }

interface AuthResult { token: string; user: User; state: UserData }

async function call<T>(path: string, { method = 'GET', body, token }: { method?: string; body?: unknown; token?: string | null } = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch('/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch { throw new ServerDown('offline') }
  const ct = res.headers.get('content-type') || ''
  if (!ct.includes('application/json')) throw new ServerDown('no api')
  const json = await res.json()
  if (!res.ok) { const e = new ApiError(json.error || 'Request failed'); e.status = res.status; throw e }
  return json as T
}

export const signup = (name: string, email: string, password: string) => call<AuthResult>('/signup', { method: 'POST', body: { name, email, password } })
export const login = (email: string, password: string) => call<AuthResult>('/login', { method: 'POST', body: { email, password } })
export const me = (token: string) => call<{ user: User; state: UserData }>('/me', { token })
export const logout = (token: string) => call<unknown>('/logout', { method: 'POST', token })
export const saveState = (token: string, state: UserData) => call<unknown>('/state', { method: 'PUT', token, body: state })
