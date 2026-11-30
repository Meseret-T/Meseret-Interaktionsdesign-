import { createServer } from 'node:http'
import { createHash, randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { dirname, extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { db, verifyPassword } from './db.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT || 4174)
const PUBLIC_DIR =
  process.env.PUBLIC_DIR || 'C:\\Users\\Meseret\\.copilot\\chats\\2026-11-25\\psychic-chainsaw-36353e0d'
const ADMIN_DIST = normalize(process.env.ADMIN_DIST || join(here, '..', 'dist'))
const COOKIE = 'ljusrum_admin'
const SESSION_MS = 8 * 60 * 60 * 1000
const PRICE_SEK = 1200

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2', '.json': 'application/json', '.ico': 'image/x-icon',
}

const sha = (value) => createHash('sha256').update(value).digest('hex')
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...securityHeaders, ...headers })
  res.end(body)
}
function json(res, status, data, headers = {}) {
  send(res, status, JSON.stringify(data), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers })
}

async function readJson(req) {
  if (!(req.headers['content-type'] || '').startsWith('application/json')) throw new Error('bad-content-type')
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > 20_000) throw new Error('too-large')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
}

function cookies(req) {
  return Object.fromEntries(
    (req.headers.cookie || '').split(';').map((part) => part.trim().split('=')).filter(([k]) => k).map(([k, ...v]) => [k, v.join('=')]),
  )
}

// Login is switched off during development. Start the server with REQUIRE_LOGIN=1 to enforce it again.
const REQUIRE_LOGIN = process.env.REQUIRE_LOGIN === '1'

function currentAdmin(req) {
  if (!REQUIRE_LOGIN) return { id: 0, email: 'Admin', loginDisabled: true }
  const token = cookies(req)[COOKIE]
  if (!token) return null
  const row = db
    .prepare(
      `SELECT a.id, a.email, s.expires_at FROM admin_sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token_hash = ?`,
    )
    .get(sha(token))
  if (!row) return null
  if (row.expires_at < Date.now()) {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(sha(token))
    return null
  }
  return { id: row.id, email: row.email }
}

function cookieHeader(req, value, maxAgeSec) {
  const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''
  return `${COOKIE}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAgeSec}${secure}`
}

const failures = new Map()
function tooManyAttempts(ip) {
  const entry = failures.get(ip)
  return entry && entry.until > Date.now() && entry.count >= 5
}
function recordFailure(ip) {
  const now = Date.now()
  const entry = failures.get(ip)
  if (!entry || entry.until < now) failures.set(ip, { count: 1, until: now + 15 * 60 * 1000 })
  else entry.count += 1
}

const SESSION_SELECT = `
  SELECT s.id, s.title, s.date, s.start_time AS startTime, s.end_time AS endTime, s.capacity, s.location,
         (SELECT COUNT(*) FROM bookings b WHERE b.session_id = s.id AND b.status = 'confirmed') AS booked
  FROM sessions s`

function sessionWithAvailability(row) {
  return { ...row, available: row.capacity == null ? null : Math.max(row.capacity - row.booked, 0) }
}

function newBookingNumber() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = randomBytes(6)
  return 'LJ-' + [...bytes].map((b) => alphabet[b % alphabet.length]).join('')
}

const clean = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

async function handleApi(req, res, url) {
  const path = url.pathname
  const ip = req.socket.remoteAddress || 'unknown'

  if (req.method === 'GET' && path === '/api/sessions') {
    return json(res, 200, db.prepare(`${SESSION_SELECT} ORDER BY s.date, s.start_time`).all().map(sessionWithAvailability))
  }

  if (req.method === 'POST' && path === '/api/bookings') {
    const body = await readJson(req)
    const sessionId = Number(body.sessionId)
    const firstName = clean(body.firstName, 100)
    const lastName = clean(body.lastName, 100)
    const email = clean(body.email, 200)
    const phone = clean(body.phone, 50)
    if (!sessionId || !firstName || !lastName || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !phone) {
      return json(res, 400, { error: 'Kontrollera dina uppgifter.' })
    }
    db.exec('BEGIN IMMEDIATE')
    try {
      const session = db.prepare(`${SESSION_SELECT} WHERE s.id = ?`).get(sessionId)
      if (!session) {
        db.exec('ROLLBACK')
        return json(res, 404, { error: 'Workshoptillfället finns inte.' })
      }
      if (session.capacity != null && session.booked >= session.capacity) {
        db.exec('ROLLBACK')
        return json(res, 409, { error: 'Tillfället är fullbokat.' })
      }
      const number = newBookingNumber()
      db.prepare(
        'INSERT INTO bookings (number, session_id, first_name, last_name, email, phone, price_sek) VALUES (?,?,?,?,?,?,?)',
      ).run(number, sessionId, firstName, lastName, email, phone, PRICE_SEK)
      db.exec('COMMIT')
      return json(res, 201, { number })
    } catch (error) {
      try { db.exec('ROLLBACK') } catch {}
      throw error
    }
  }

  if (req.method === 'POST' && path === '/api/admin/login') {
    if (tooManyAttempts(ip)) return json(res, 429, { error: 'För många försök. Vänta en stund.' })
    const body = await readJson(req)
    const admin = db.prepare('SELECT id, email, password_hash FROM admins WHERE email = ?').get(clean(body.email, 200).toLowerCase())
    const ok = admin && typeof body.password === 'string' && verifyPassword(body.password, admin.password_hash)
    if (!ok) {
      recordFailure(ip)
      return json(res, 401, { error: 'Fel e-post eller lösenord.' })
    }
    failures.delete(ip)
    const token = randomBytes(32).toString('hex')
    db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(Date.now())
    db.prepare('INSERT INTO admin_sessions (token_hash, admin_id, expires_at) VALUES (?,?,?)').run(sha(token), admin.id, Date.now() + SESSION_MS)
    return json(res, 200, { email: admin.email }, { 'Set-Cookie': cookieHeader(req, token, SESSION_MS / 1000) })
  }

  if (req.method === 'POST' && path === '/api/admin/logout') {
    const token = cookies(req)[COOKIE]
    if (token) db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(sha(token))
    return json(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader(req, '', 0) })
  }

  if (path.startsWith('/api/admin/')) {
    const admin = currentAdmin(req)
    if (!admin) return json(res, 401, { error: 'Inte inloggad.' })

    if (req.method === 'GET' && path === '/api/admin/me') return json(res, 200, admin)

    if (req.method === 'GET' && path === '/api/admin/sessions') {
      return json(res, 200, db.prepare(`${SESSION_SELECT} ORDER BY s.date, s.start_time`).all().map(sessionWithAvailability))
    }

    if (req.method === 'GET' && path === '/api/admin/bookings') {
      const sessionId = Number(url.searchParams.get('session'))
      const rows = db
        .prepare(
          `SELECT id, number, first_name AS firstName, last_name AS lastName, email, status
           FROM bookings WHERE session_id = ? ORDER BY last_name COLLATE NOCASE, first_name COLLATE NOCASE`,
        )
        .all(sessionId)
      return json(res, 200, rows)
    }

    const cancel = path.match(/^\/api\/admin\/bookings\/(\d+)\/cancel$/)
    if (req.method === 'POST' && cancel) {
      const result = db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(Number(cancel[1]))
      return result.changes ? json(res, 200, { ok: true }) : json(res, 404, { error: 'Bokningen finns inte.' })
    }

    const match = path.match(/^\/api\/admin\/bookings\/(\d+)$/)
    if (req.method === 'GET' && match) {
      const row = db
        .prepare(
          `SELECT b.id, b.number, b.first_name AS firstName, b.last_name AS lastName, b.email, b.phone, b.status,
                  b.price_sek AS priceSek, b.created_at AS createdAt, b.session_id AS sessionId,
                  s.title, s.date, s.start_time AS startTime, s.end_time AS endTime, s.location
           FROM bookings b JOIN sessions s ON s.id = b.session_id WHERE b.id = ?`,
        )
        .get(Number(match[1]))
      return row ? json(res, 200, row) : json(res, 404, { error: 'Bokningen finns inte.' })
    }
  }

  return json(res, 404, { error: 'Not found' })
}

async function serveFile(res, root, relative, fallback) {
  const file = normalize(join(root, relative))
  if (file !== root && !file.startsWith(root + sep)) return send(res, 403, 'Forbidden')
  try {
    const data = await readFile(file)
    return send(res, 200, data, { 'Content-Type': types[extname(file).toLowerCase()] || 'application/octet-stream' })
  } catch {
    if (!fallback) return send(res, 404, 'Not found')
    try {
      return send(res, 200, await readFile(join(root, fallback)), { 'Content-Type': types['.html'], 'Cache-Control': 'no-store' })
    } catch {
      return send(res, 404, 'Not found')
    }
  }
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    const path = decodeURIComponent(url.pathname)
    if (path.startsWith('/api/')) return await handleApi(req, res, url)
    if (path === '/admin' || path.startsWith('/admin/')) {
      const rel = path.replace(/^\/admin\/?/, '')
      return await serveFile(res, ADMIN_DIST, rel || 'index.html', 'index.html')
    }
    return await serveFile(res, normalize(PUBLIC_DIR), path === '/' ? 'index.html' : path.slice(1))
  } catch (error) {
    console.error(error)
    json(res, error instanceof SyntaxError || error.message === 'bad-content-type' || error.message === 'too-large' ? 400 : 500, { error: 'Något gick fel.' })
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Ljusrum: http://127.0.0.1:${PORT}/  och  /admin`))
