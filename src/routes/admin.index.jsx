import { createFileRoute, useLocation, useNavigate, useRouter } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import {
  api, formatCreated, formatLongDate, formatPrice, formatSessionShort, statusLabels,
} from '../api'

function SessionPicker({ sessions, selected, onSelect }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="adm-picker" ref={ref}>
      <button type="button" className="adm-picker-btn" aria-haspopup="listbox" aria-expanded={open} aria-labelledby="adm-session-label" onClick={() => setOpen(!open)}>
        <span>{formatSessionShort(selected)}</span>
        <span className="adm-caret" aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul className="adm-picker-list" role="listbox" aria-labelledby="adm-session-label">
          {sessions.map((item) => (
            <li key={item.id} role="option" aria-selected={item.id === selected.id}>
              <button type="button" className={item.id === selected.id ? 'is-active' : ''} onClick={() => { setOpen(false); onSelect(item.id) }}>
                <strong>{formatSessionShort(item)}</strong>
                <small>{item.capacity != null ? `${item.booked} bokade · ${item.available} lediga` : `${item.booked} bokade`}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export const Route = createFileRoute('/admin/')({
  validateSearch: (search) => ({
    w: search.w ? Number(search.w) || undefined : undefined,
    b: search.b ? Number(search.b) || undefined : undefined,
    q: typeof search.q === 'string' && search.q ? search.q : undefined,
    s: search.s === 'confirmed' || search.s === 'cancelled' ? search.s : undefined,
  }),
  loaderDeps: ({ search: { w, b } }) => ({ w, b }),
  loader: async ({ deps }) => {
    const sessions = await api('/api/admin/sessions')
    const selected = sessions.find((s) => s.id === deps.w) ?? sessions[0]
    const bookings = selected ? await api(`/api/admin/bookings?session=${selected.id}`) : []
    let booking = null
    if (deps.b) {
      try {
        booking = await api(`/api/admin/bookings/${deps.b}`)
      } catch (error) {
        if (error.status !== 404) throw error
      }
    }
    return { sessions, selected, bookings, booking }
  },
  component: Participants,
})

const isNarrow = () => window.matchMedia('(max-width: 999px)').matches

function Participants() {
  const { sessions, selected, bookings, booking } = Route.useLoaderData()
  const { q = '', s = '', b } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const router = useRouter()
  const fromList = useLocation({ select: (l) => Boolean(l.state?.fromList) })
  const savedScroll = useRef(0)

  const setFilters = (patch) =>
    navigate({ search: (prev) => ({ ...prev, w: selected?.id, ...patch }), replace: true, resetScroll: false })

  function openBooking(id) {
    savedScroll.current = window.scrollY
    navigate({ search: (prev) => ({ ...prev, w: selected.id, b: id }), state: { fromList: true }, resetScroll: false })
    if (isNarrow()) setTimeout(() => window.scrollTo(0, 0), 0)
  }

  function closeBooking() {
    // History back restores the exact list URL (workshop, search, filter).
    if (fromList) router.history.back()
    else navigate({ search: (prev) => ({ ...prev, b: undefined }), resetScroll: false })
    if (isNarrow()) setTimeout(() => window.scrollTo(0, savedScroll.current), 60)
  }

  useEffect(() => {
    if (!b) return
    const onClick = (e) => {
      if (isNarrow()) return
      const keep = '.adm-detailcol, .adm-table tbody tr, button, a, input, select, label, [role="listbox"], [role="menu"]'
      if (e.target.closest?.(keep)) return
      closeBooking()
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  })

  async function cancelBooking() {
    if (!window.confirm(`Avboka ${booking.firstName} ${booking.lastName}? Platsen blir ledig igen.`)) return
    await api(`/api/admin/bookings/${booking.id}/cancel`, { method: 'POST', body: {} })
    router.invalidate()
  }

  if (!selected) {
    return (
      <main className="adm-main">
        <h1>Deltagare</h1>
        <p className="adm-muted">Inga workshoptillfällen finns ännu.</p>
      </main>
    )
  }

  const needle = q.trim().toLocaleLowerCase('sv')
  const visible = bookings.filter(
    (item) =>
      (!s || item.status === s) &&
      (!needle || `${item.firstName} ${item.lastName} ${item.email}`.toLocaleLowerCase('sv').includes(needle)),
  )
  const showDetail = Boolean(b)

  return (
    <main className={`adm-main${showDetail ? ' has-detail' : ''}`}>
      <div className="adm-top">
        <div className="adm-hero">
          <h1>Deltagare</h1>
          <p>Välj tillfälle och se vilka som har bokat.</p>
        </div>
        <div className="adm-field">
          <span className="adm-label" id="adm-session-label">Workshoptillfälle</span>
          <SessionPicker
            sessions={sessions}
            selected={selected}
            onSelect={(id) => navigate({ search: { w: id }, replace: true })}
          />
          <p className="adm-session-title">{selected.title}</p>
        </div>

        <section className="adm-overview" aria-label="Överblick">
          <div className="adm-stat"><dd>{selected.booked}</dd><dt>Bokade platser</dt></div>
          {selected.capacity != null && <div className="adm-stat"><dd>{selected.available}</dd><dt>Lediga platser</dt></div>}
        </section>
        {selected.capacity != null && <p className="adm-max">Max {selected.capacity} deltagare</p>}
      </div>

      <div className="adm-split">
        <section className="adm-listcol" aria-label="Deltagarlista">
          <div className="adm-filters">
            <input
              type="search"
              aria-label="Sök deltagare"
              placeholder="Sök på namn eller e-post"
              value={q}
              onChange={(e) => setFilters({ q: e.target.value || undefined })}
            />
            <select aria-label="Status" value={s} onChange={(e) => setFilters({ s: e.target.value || undefined })}>
              <option value="">Alla statusar</option>
              <option value="confirmed">Bekräftade</option>
              <option value="cancelled">Avbokade</option>
            </select>
          </div>

          {bookings.length === 0 ? (
            <p className="adm-empty">Inga bokningar för det här tillfället ännu.</p>
          ) : visible.length === 0 ? (
            <p className="adm-empty">Inga deltagare matchar sökningen.</p>
          ) : (
            <table className="adm-table">
              <thead>
                <tr><th>Namn</th><th>E-post</th><th>Bokningsnr</th><th>Status</th></tr>
              </thead>
              <tbody>
                {visible.map((item) => (
                  <tr key={item.id} className={item.id === b ? 'is-selected' : ''} onClick={() => openBooking(item.id)}>
                    <td data-label="Namn">
                      <button type="button" className="adm-rowbtn" aria-current={item.id === b} onClick={(e) => { e.stopPropagation(); openBooking(item.id) }}>
                        {item.firstName} {item.lastName}
                      </button>
                    </td>
                    <td data-label="E-post">{item.email}</td>
                    <td data-label="Bokningsnr">{item.number}</td>
                    <td data-label="Status"><span className={`adm-badge is-${item.status}`}>{statusLabels[item.status] ?? item.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <aside className="adm-detailcol" aria-label="Bokningsuppgifter">
          {booking ? (
            <article className="adm-detail">
              <button type="button" className="adm-back" onClick={closeBooking}>‹ Tillbaka till deltagarlistan</button>
              <header>
                <h2>{booking.firstName} {booking.lastName}</h2>
                <span className={`adm-badge is-${booking.status}`}>{statusLabels[booking.status] ?? booking.status}</span>
              </header>

              <section>
                <h3>Kontakt</h3>
                <dl className="adm-details">
                  <div><dt>E-post</dt><dd><a href={`mailto:${booking.email}`}>{booking.email}</a></dd></div>
                  <div><dt>Telefonnummer</dt><dd><a href={`tel:${booking.phone}`}>{booking.phone}</a></dd></div>
                </dl>
              </section>
              <section>
                <h3>Workshop</h3>
                <dl className="adm-details">
                  <div><dt>Namn</dt><dd>{booking.title}</dd></div>
                  <div><dt>Datum</dt><dd>{formatLongDate(booking.date)}</dd></div>
                  <div><dt>Tid</dt><dd>{booking.startTime}–{booking.endTime}</dd></div>
                  <div><dt>Plats</dt><dd>{booking.location}</dd></div>
                </dl>
              </section>
              <section>
                <h3>Bokningsuppgifter</h3>
                <dl className="adm-details">
                  <div><dt>Bokningsnummer</dt><dd>{booking.number}</dd></div>
                  <div><dt>Bokad</dt><dd>{formatCreated(booking.createdAt)}</dd></div>
                  <div><dt>Pris</dt><dd>{formatPrice(booking.priceSek)}<br />* Betalas på plats</dd></div>
                </dl>
              </section>
              {booking.status === 'confirmed' && (
                <button type="button" className="adm-danger" onClick={cancelBooking}>Avboka deltagare</button>
              )}
              <button type="button" className="adm-primary adm-close" onClick={closeBooking}>Tillbaka till deltagarlistan</button>
            </article>
          ) : (
            <div className="adm-placeholder">
              <p>{b ? 'Bokningen hittades inte.' : 'Välj en deltagare i listan för att se bokningsuppgifterna.'}</p>
            </div>
          )}
        </aside>
      </div>
    </main>
  )
}
