// OuroBoros API – accounts + per-user scan data.
// Storage is a single JSON file (server/data/db.json) so it runs anywhere with zero setup.
// For production, swap `load`/`save` for PostgreSQL – the routes stay the same.
import express from 'express'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, 'data')
const DB_FILE = path.join(DATA_DIR, 'db.json')
const PORT = process.env.PORT || 8787

fs.mkdirSync(DATA_DIR, { recursive: true })

function load() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) } catch { return { users: [], sessions: {} } }
}
function save(db) {
  const tmp = DB_FILE + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(db))
  fs.renameSync(tmp, DB_FILE)
}

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex')
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString('hex')
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, createdAt: u.createdAt })
const EMPTY = { scans: [], events: [] }

const app = express()
app.use(express.json({ limit: '2mb' }))

// very small in-memory brute-force guard
const attempts = new Map()
function limited(req) {
  const k = req.ip
  const now = Date.now()
  const list = (attempts.get(k) || []).filter((t) => now - t < 15 * 60 * 1000)
  attempts.set(k, list)
  return list.length >= 15
}
const noteAttempt = (req) => attempts.set(req.ip, [...(attempts.get(req.ip) || []), Date.now()])

function startSession(db, userId) {
  const token = crypto.randomBytes(32).toString('hex')
  db.sessions[sha(token)] = { userId, createdAt: Date.now() }
  return token
}

function auth(req, res, next) {
  const h = req.headers.authorization || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : ''
  const db = load()
  const s = token && db.sessions[sha(token)]
  const user = s && db.users.find((u) => u.id === s.userId)
  if (!user) return res.status(401).json({ error: 'Please log in again.' })
  req.db = db
  req.user = user
  req.tokenHash = sha(token)
  next()
}

app.post('/api/signup', (req, res) => {
  if (limited(req)) return res.status(429).json({ error: 'Too many attempts. Try again later.' })
  noteAttempt(req)
  const name = String(req.body?.name || '').trim().slice(0, 60)
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')
  if (name.length < 2) return res.status(400).json({ error: 'Please enter your name.' })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' })
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' })
  const db = load()
  if (db.users.some((u) => u.email === email)) return res.status(409).json({ error: 'An account with this email already exists.' })
  const salt = crypto.randomBytes(16).toString('hex')
  const user = { id: crypto.randomUUID(), name, email, salt, hash: hashPw(password, salt), createdAt: new Date().toISOString(), state: EMPTY }
  db.users.push(user)
  const token = startSession(db, user.id)
  save(db)
  res.json({ token, user: publicUser(user), state: user.state })
})

app.post('/api/login', (req, res) => {
  if (limited(req)) return res.status(429).json({ error: 'Too many attempts. Try again later.' })
  noteAttempt(req)
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')
  const db = load()
  const user = db.users.find((u) => u.email === email)
  const ok = user && crypto.timingSafeEqual(Buffer.from(hashPw(password, user.salt), 'hex'), Buffer.from(user.hash, 'hex'))
  if (!ok) return res.status(401).json({ error: 'Email or password is incorrect.' })
  const token = startSession(db, user.id)
  save(db)
  res.json({ token, user: publicUser(user), state: user.state || EMPTY })
})

app.post('/api/logout', auth, (req, res) => {
  delete req.db.sessions[req.tokenHash]
  save(req.db)
  res.json({ ok: true })
})

app.get('/api/me', auth, (req, res) => res.json({ user: publicUser(req.user), state: req.user.state || EMPTY }))

app.put('/api/state', auth, (req, res) => {
  const { scans, events } = req.body || {}
  if (!Array.isArray(scans) || !Array.isArray(events)) return res.status(400).json({ error: 'Bad data' })
  req.user.state = { scans: scans.slice(0, 500), events: events.slice(0, 5000) }
  save(req.db)
  res.json({ ok: true })
})

// serve the built app (npm run build && npm start)
const DIST = path.join(__dirname, '..', 'dist')
if (fs.existsSync(DIST)) app.use(express.static(DIST))

app.listen(PORT, () => console.log(`OuroBoros API on http://localhost:${PORT}`))
