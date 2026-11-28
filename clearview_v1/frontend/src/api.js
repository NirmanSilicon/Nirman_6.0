// Thin client for the local ClearView API. The UI never talks to anything else.
const TOKEN_KEY = 'clearview.token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY))

export class ApiError extends Error {
  constructor(status, code, detail) {
    super(code || `HTTP ${status}`)
    this.status = status
    this.code = code
    this.detail = detail
  }
}

function headers(extra = {}) {
  const h = { ...extra }
  const t = getToken()
  if (t) h.Authorization = `Bearer ${t}`
  return h
}

async function handle(res) {
  if (res.status === 401) {
    const body = await res.json().catch(() => ({}))
    const code = body?.detail?.code || 'signin_required'
    if (code !== 'wrong_passcode') {
      setToken(null)
      window.dispatchEvent(new CustomEvent('clearview:signout', { detail: code }))
    }
    throw new ApiError(401, code)
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const d = body?.detail
    if (Array.isArray(d)) throw new ApiError(res.status, 'invalid_input', d)
    throw new ApiError(res.status, d?.code || 'request_failed', d?.detail)
  }
  const type = res.headers.get('content-type') || ''
  return type.includes('application/json') ? res.json() : res.text()
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const opts = { method, headers: headers() }
  if (form) opts.body = form
  else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json'
    opts.body = JSON.stringify(body)
  }
  let res
  try {
    res = await fetch(`/api${path}`, opts)
  } catch {
    throw new ApiError(0, 'network')
  }
  return handle(res)
}

export async function download(path, filename) {
  const res = await fetch(`/api${path}`, { headers: headers() })
  if (!res.ok) return handle(res)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function fetchBlob(path) {
  const res = await fetch(`/api${path}`, { headers: headers() })
  if (!res.ok) return handle(res)
  return res.blob()
}

// Server-sent events over POST, so the passcode token stays in a header.
export async function streamAsk(text, onEvent) {
  const res = await fetch('/api/ask', {
    method: 'POST',
    headers: headers({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ text }),
  })
  if (!res.ok) return handle(res)
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buf = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buf += decoder.decode(value, { stream: true })
    let i
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const chunk = buf.slice(0, i)
      buf = buf.slice(i + 2)
      const line = chunk.split('\n').find((l) => l.startsWith('data: '))
      if (line) onEvent(JSON.parse(line.slice(6)))
    }
  }
}
