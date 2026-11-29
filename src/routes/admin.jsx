import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'

export const Route = createFileRoute('/admin')({
  component: Admin,
  head: () => ({ meta: [{ title: 'Admin · LJUSRUM studio' }] }),
})

function Admin() {
  const [selectedDate, setSelectedDate] = useState('14 november 2026')
  const [search, setSearch] = useState('')
  const [selectedParticipant, setSelectedParticipant] = useState(null)
  const [showAllDates, setShowAllDates] = useState(false)

  const participants = [
    { initials: 'AL', name: 'Alma Lind', email: 'alma.lind@example.com', phone: '074-748 43 89', booked: 'Bokade 6 nov' },
    { initials: 'RB', name: 'Robin Berg', email: 'robin.berg@example.com', phone: '073-215 18 42', booked: 'Bokade 1 nov' },
    { initials: 'SK', name: 'Sam Ek', email: 'sam.ek@example.com', phone: '070-614 29 71', booked: 'Bokade 27 okt' },
  ]

  const filteredParticipants = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('sv')
    if (!query) return participants
    return participants.filter((participant) =>
      `${participant.name} ${participant.email}`.toLocaleLowerCase('sv').includes(query),
    )
  }, [search])

  const dates = [
    { label: 'LÖR 14 nov', date: '14 november 2026', count: 3 },
    { label: 'LÖR 21 nov', date: '21 november 2026', count: 2 },
    { label: 'LÖR 28 nov', date: '28 november 2026', count: 1 },
  ]

  return (
    <div className="admin-page">
      <header className="admin-header">
        <a className="admin-brand" href="/" aria-label="LJUSRUM studio, till startsidan">
          LJUSRUM
          <span>studio</span>
        </a>
        <button className="admin-account" type="button" aria-label="Öppna adminmeny">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c.8-4.3 3.5-6.5 8-6.5s7.2 2.2 8 6.5" />
          </svg>
          <span>Admin</span>
          <svg className="admin-chevron" viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
      </header>

      <div className="admin-shell">
        <aside className="admin-sidebar" aria-label="Administrationsmeny">
          <nav>
            <button className="is-active" type="button">Bokningsöversikt</button>
            <button type="button">Lägg till bokningar</button>
            <button type="button">Workshops</button>
            <button type="button">Inställningar</button>
          </nav>
        </aside>

        <main className="admin-content">
          <section className="admin-intro">
            <h1>Deltagare</h1>
            <p>Hantera bokningar och deltagare per workshopstilfälle.</p>
          </section>

          <section className="date-section" aria-labelledby="date-heading">
            <h2 id="date-heading">Välj workshopdatum</h2>
            <p className="date-kicker">Kommande tillfällen</p>
            <div className="date-grid">
              {dates.map((item) => (
                <button
                  className={`admin-date-card${selectedDate === item.date ? ' is-selected' : ''}`}
                  type="button"
                  key={item.date}
                  onClick={() => setSelectedDate(item.date)}
                >
                  <strong>{item.label}</strong>
                  <span>Antal bokningar</span>
                  <b>{item.count} av 10 st</b>
                  <span className="capacity-track" aria-hidden="true">
                    <span style={{ width: `${item.count * 10}%` }} />
                  </span>
                </button>
              ))}
            </div>
            <button
              className="show-dates"
              type="button"
              aria-expanded={showAllDates}
              onClick={() => setShowAllDates((current) => !current)}
            >
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <rect x="3" y="4.5" width="14" height="12" rx="1.5" />
                <path d="M6 2.5v4M14 2.5v4M3 8h14" />
              </svg>
              {showAllDates ? 'Dölj alla datum' : 'Visa alla datum'}
            </button>
          </section>

          <section className="participant-section" aria-labelledby="participant-heading">
            <header className="participant-heading">
              <div>
                <h2 id="participant-heading">{selectedDate}</h2>
                <p>Fotoworkshop – Grundkurs i fotografi</p>
              </div>
              <span>{filteredParticipants.length} deltagare</span>
            </header>

            <label className="participant-search">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.5" cy="10.5" r="5.5" />
                <path d="m15 15 4.5 4.5" />
              </svg>
              <span>Sök deltagare</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Sök deltagare..."
              />
            </label>

            <div className="participant-list">
              {filteredParticipants.map((participant) => (
                <button
                  className="participant-card"
                  type="button"
                  key={participant.email}
                  onClick={() => setSelectedParticipant(participant)}
                >
                  <span className="participant-avatar">{participant.initials}</span>
                  <span className="participant-name">
                    <strong>{participant.name}</strong>
                    <span>{participant.email}</span>
                  </span>
                  <span className="participant-booked">{participant.booked}</span>
                  <svg className="participant-arrow" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="m6 3 5 5-5 5" />
                  </svg>
                </button>
              ))}
              {filteredParticipants.length === 0 && (
                <p className="participant-empty">Inga deltagare matchar sökningen.</p>
              )}
            </div>
          </section>
        </main>
      </div>

      {selectedParticipant && (
        <div
          className="participant-detail-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedParticipant(null)
          }}
        >
          <aside
            className="participant-detail"
            role="dialog"
            aria-modal="true"
            aria-label={`Bokningsuppgifter för ${selectedParticipant.name}`}
          >
            <header>
              <h2>{selectedParticipant.name}</h2>
              <button type="button" aria-label="Stäng bokningsuppgifter" onClick={() => setSelectedParticipant(null)}>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M4 4l12 12M16 4 4 16" />
                </svg>
              </button>
            </header>

            <div className="detail-contact">
              <div>
                <span>E-post</span>
                <strong>{selectedParticipant.email}</strong>
              </div>
              <div>
                <span>Telefonnummer</span>
                <strong>{selectedParticipant.phone}</strong>
              </div>
            </div>

            <div className="detail-section">
              <h3>Workshop</h3>
              <strong>Ta kontroll över din kamera</strong>
              <p>{selectedDate}<br />Kl. 10:00–15:00<br />Ljusrum fotostudio, Södermalm</p>
            </div>

            <div className="detail-section">
              <h3>Bokningsuppgifter</h3>
              <p>Bokade: 4 november 2026<br />Pris: 1 200 kr inkl. moms<br />* Betalar på plats</p>
            </div>

            <div className="detail-actions">
              <button className="cancel-button" type="button">Avboka</button>
              <button className="message-button" type="button">Skicka meddelande</button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
