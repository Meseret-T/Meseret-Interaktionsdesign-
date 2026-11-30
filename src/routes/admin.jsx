import { createFileRoute, Outlet, useRouter } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import '../admin.css'

export const Route = createFileRoute('/admin')({
  loader: async () => {
    try {
      return { admin: await api('/api/admin/me') }
    } catch (error) {
      if (error.status === 401) return { admin: null }
      throw error
    }
  },
  component: AdminLayout,
  head: () => ({ meta: [{ title: 'Admin · LJUSRUM studio' }] }),
})

function AdminLayout() {
  const { admin } = Route.useLoaderData()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e) => { if (!menuRef.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  async function logout() {
    setOpen(false)
    await api('/api/admin/logout', { method: 'POST', body: {} })
    router.invalidate()
  }

  return (
    <div className="adm admin-page">
      <header className="adm-header">
        <a className="adm-brand" href="/admin">LJUSRUM<span>studio</span></a>
        {admin && (
          <div className="adm-menu" ref={menuRef}>
            <button type="button" className="adm-menu-btn" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(!open)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>
              Admin <span className="adm-caret" aria-hidden="true">▾</span>
            </button>
            {open && (
              <nav className="adm-menu-panel" role="menu" aria-label="Adminmeny">
                <p className="adm-menu-head">Hantera kurser</p>
                <a role="menuitem" className="adm-menu-item is-sub" href="/admin" onClick={(e) => { e.preventDefault(); setOpen(false); router.navigate({ to: '/admin' }) }}>Deltagare</a>
                <span role="menuitem" aria-disabled="true" className="adm-menu-item is-off">Projekt <small>Kommer snart</small></span>
                <span role="menuitem" aria-disabled="true" className="adm-menu-item is-off">Bildgalleri <small>Kommer snart</small></span>
                <span role="menuitem" aria-disabled="true" className="adm-menu-item is-off">Kalender <small>Kommer snart</small></span>
                <span role="menuitem" aria-disabled="true" className="adm-menu-item is-off">Inställningar <small>Kommer snart</small></span>
                <button type="button" role="menuitem" className="adm-menu-item is-logout" onClick={logout}>Logga ut</button>
              </nav>
            )}
          </div>
        )}
      </header>
      {admin ? <Outlet /> : <Login onDone={() => router.invalidate()} />}
      <footer className="adm-footer">
        <div className="adm-footer-inner">
          <div>
            <span className="adm-brand">LJUSRUM<span>studio</span></span>
            <p>Fotoworkshops på Södermalm, Stockholm.</p>
          </div>
          <div className="adm-footer-contact">
            <h2>Kontakt</h2>
            <a href="mailto:info@ljusrum.se">info@ljusrum.se</a>
            <a href="tel:+4689543223">+46 8 954 32 23</a>
            <span>Södermalm, Stockholm</span>
          </div>
        </div>
        <div className="adm-footer-bottom">© 2026 LJUSRUM studio</div>
      </footer>
    </div>
  )
}

function Login({ onDone }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await api('/api/admin/login', { method: 'POST', body: { email: form.get('email'), password: form.get('password') } })
      onDone()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <main className="adm-main adm-narrow">
      <h1>Logga in</h1>
      <p className="adm-muted">Endast för administratörer.</p>
      <form className="adm-card adm-form" onSubmit={submit}>
        <label>E-post<input name="email" type="email" autoComplete="username" required /></label>
        <label>Lösenord<input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p className="adm-error" role="alert">{error}</p>}
        <button className="adm-primary" disabled={busy}>Logga in</button>
      </form>
    </main>
  )
}
