const title = 'Fotoworkshop – Ta kontroll över din kamera'
const base = { title, startTime: '10:00', endTime: '15:00', capacity: 10, location: 'Ljusrum fotostudio, Södermalm' }

const sessions = [
  { id: 1, date: '2026-12-13', ...base },
  { id: 2, date: '2026-12-20', ...base },
  { id: 3, date: '2027-01-10', ...base },
]

const person = (id, sessionId, firstName, lastName, phone, status = 'confirmed') => ({
  id,
  number: `LJ-${String(100000 + id * 7919).slice(-6)}`,
  sessionId,
  firstName,
  lastName,
  email: `${firstName}.${lastName}@exempel.se`.toLowerCase(),
  phone,
  status,
  priceSek: 1200,
  createdAt: '2026-11-20T09:00:00.000Z',
})

const bookings = [
  person(1, 1, 'Alma', 'Lind', '070 123 45 67'),
  person(2, 1, 'Robin', 'Berg', '070 234 56 78'),
  person(3, 1, 'Sam', 'Ek', '073 345 67 89'),
  person(4, 1, 'Nora', 'Svensson', '072 456 78 90', 'cancelled'),
  person(5, 2, 'Elin', 'Nyström', '070 567 89 01'),
  person(6, 2, 'Oskar', 'Holm', '076 678 90 12'),
  person(7, 3, 'Maja', 'Lundgren', '070 789 01 23'),
]

const sessionOut = (s) => {
  const booked = bookings.filter((b) => b.sessionId === s.id && b.status === 'confirmed').length
  return { ...s, booked, available: Math.max(s.capacity - booked, 0) }
}

const detail = (b) => ({ ...b, ...sessions.find((s) => s.id === b.sessionId) , id: b.id })

export async function demoApi(path, options = {}) {
  const url = new URL(path, 'http://demo')
  const p = url.pathname
  const fail = (status) => Object.assign(new Error('Hittades inte.'), { status })

  if (p === '/api/admin/me') return { id: 0, email: 'Admin', loginDisabled: true }
  if (p === '/api/admin/logout') return {}
  if (p === '/api/admin/sessions') return sessions.map(sessionOut)
  if (p === '/api/admin/bookings') {
    const id = Number(url.searchParams.get('session'))
    return bookings
      .filter((b) => b.sessionId === id)
      .sort((a, b) => a.lastName.localeCompare(b.lastName, 'sv'))
      .map(({ id, number, firstName, lastName, email, status }) => ({ id, number, firstName, lastName, email, status }))
  }
  const cancel = p.match(/^\/api\/admin\/bookings\/(\d+)\/cancel$/)
  if (cancel) {
    const b = bookings.find((x) => x.id === Number(cancel[1]))
    if (!b) throw fail(404)
    b.status = 'cancelled'
    return {}
  }
  const one = p.match(/^\/api\/admin\/bookings\/(\d+)$/)
  if (one) {
    const b = bookings.find((x) => x.id === Number(one[1]))
    if (!b) throw fail(404)
    return detail(b)
  }
  throw fail(404)
}
