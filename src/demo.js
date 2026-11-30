const title = 'Fotoworkshop – Ta kontroll över din kamera'
const base = { title, startTime: '10:00', endTime: '15:00', capacity: 10, location: 'Ljusrum fotostudio, Södermalm' }

const sessions = [
  { id: 1, date: '2026-11-14', ...base },
  { id: 2, date: '2026-11-21', ...base },
  { id: 3, date: '2026-11-28', ...base },
]

const person = (id, sessionId, number, firstName, lastName, phone, status = 'confirmed') => ({
  id,
  number,
  sessionId,
  firstName,
  lastName,
  email: `${firstName}.${lastName}@exampel.com`.toLowerCase(),
  phone,
  status,
  priceSek: 1200,
  createdAt: '2026-11-10T09:00:00.000Z',
})

const bookings = [
  person(1, 1, 'LJ-JZMMSV', 'Alma', 'Lind', '070 123 45 67'),
  person(2, 1, 'LJ-6GZMDD', 'Robin', 'Berg', '070 234 56 78'),
  person(3, 1, 'LJ-ZGVKS2', 'Sam', 'Ek', '073 345 67 89'),
  person(4, 2, 'LJ-P9VESP', 'Kim', 'Dahl', '070 456 78 90'),
  person(5, 2, 'LJ-C53R3F', 'Axel', 'Holm', '076 567 89 01'),
  person(6, 2, 'LJ-87LYLP', 'Alma', 'Lind', '070 123 45 67', 'cancelled'),
  person(7, 3, 'LJ-D7PNVH', 'Robin', 'Berg', '070 234 56 78'),
  person(8, 3, 'LJ-ASD3N8', 'Noor', 'Lund', '072 678 90 12'),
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
