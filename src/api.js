import { demoApi } from './demo.js'

// Without a backend (e.g. static hosting) the admin falls back to demo data.
export async function api(path, options = {}) {
  try {
    return await realApi(path, options)
  } catch (error) {
    if (path.startsWith('/api/admin') && (error.status === 404 || error.status === undefined || error.name === 'SyntaxError')) {
      return demoApi(path, options)
    }
    throw error
  }
}

async function realApi(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(data.error || 'Något gick fel.')
    error.status = response.status
    throw error
  }
  return data
}

const longDate = new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' })
const shortDate = new Intl.DateTimeFormat('sv-SE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const dateTime = new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })

const asDate = (iso) => new Date(`${iso}T12:00:00`)
export const formatLongDate = (iso) => longDate.format(asDate(iso))
export const formatSessionShort = (s) => `${shortDate.format(asDate(s.date))} · ${s.startTime}–${s.endTime}`
export const formatSessionLabel = (s) =>
  `${s.title} · ${shortDate.format(asDate(s.date))} · ${s.startTime}–${s.endTime}`
export const formatCreated = (iso) => dateTime.format(new Date(iso))
export const formatPrice = (sek) => `${sek.toLocaleString('sv-SE')} kr inkl. moms`

export const statusLabels = { confirmed: 'Bekräftad', cancelled: 'Avbokad' }
