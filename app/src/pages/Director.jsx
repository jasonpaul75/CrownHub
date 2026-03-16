import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { getErrorMessage } from '../errorMessages'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { auth, db, functions, httpsCallable } from '../firebase'
import { signOut } from 'firebase/auth'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import { gold, goldLight, btnSecondary, cardGlass, btnDark } from '../theme'

export default function Director() {
  const navigate = useNavigate()
  const { hasEventAccess, canCreate, userDoc } = useDirectorContext()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '', date: '', location: '' })
  const [message, setMessage] = useState('')

  const uid = auth.currentUser?.uid
  const navBtn = { ...btnSecondary, textDecoration: 'none' }

  useEffect(() => {
    if (!uid) return
    async function load() {
      try {
        const q = query(collection(db, 'events'), where('directorId', '==', uid))
        const snap = await getDocs(q)
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((ev) => !ev.disabled)
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setEvents(list)
      } catch (e) {
        setMessage(e.message || 'Could not load events.')
      }
      setLoading(false)
    }
    load()
  }, [uid])

  async function handleCreate(e) {
    e.preventDefault()
    setMessage('')
    if (!uid) return
    setCreating(true)
    try {
      const createEvent = httpsCallable(functions, 'createEvent')
      const { data } = await createEvent({
        name: form.name.trim(),
        date: form.date,
        location: form.location.trim(),
        schedule: '',
      })
      setForm({ name: '', date: '', location: '' })
      setCreating(false)
      setMessage('Event created!')
      navigate(`/director/event/${data.eventId}`)
    } catch (err) {
      setMessage(getErrorMessage(err, 'Could not create event. Please try again.'))
      setCreating(false)
    }
  }

  if (!hasEventAccess) {
    return (
      <div style={{ padding: 24, fontFamily: "'Outfit', sans-serif" }}>
        <img src="/director-hero.png" alt="Crown Hub" style={{ width: '100%', maxWidth: 720, height: 'auto', display: 'block', margin: '0 auto 24px', borderRadius: 12 }} />
        <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 700, color: gold, margin: '0 0 8px 0', fontSize: 'clamp(1.75rem, 4vw, 2.25rem)' }}>Crown Hub — Director</h1>
        <p style={{ marginBottom: 20, color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>Your director profile is active. Participate in the social community.</p>
        <p style={{ marginBottom: 24, fontSize: 14, display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link to="/director/quick-start" style={navBtn}>Quick Start</Link>
          <Link to="/director/guide" style={navBtn}>Director Guide</Link>
        </p>
        <DirectorUpgradePrompt
          title="Upgrade to create and manage events"
          message="Upgrade to a monthly subscription to create events, assign judges, and use live scoring. Your profile stays active with pay-per-event."
        />
        <button
          onClick={() => signOut(auth)}
          style={{
            marginTop: 24,
            padding: '10px 24px',
            background: 'rgba(100, 80, 120, 0.6)',
            color: goldLight,
            border: `1px solid ${gold}`,
            borderRadius: 10,
            cursor: 'pointer',
            fontWeight: 500,
          }}
        >
          Sign out
        </button>
      </div>
    )
  }

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 800, margin: '0 auto', textAlign: 'center', width: '100%', fontFamily: "'Outfit', sans-serif" }}>
      <img src="/director-hero.png" alt="Crown Hub" style={{ width: '100%', maxWidth: 720, height: 'auto', display: 'block', margin: '0 auto 24px', borderRadius: 12 }} />
      <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 700, color: gold, margin: '0 0 8px 0', fontSize: 'clamp(1.75rem, 4vw, 2.25rem)' }}>Crown Hub — Director</h1>
      <p style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>Create and manage your pageant events.</p>
      <p style={{ marginBottom: 32, fontSize: 14, display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link to="/director/quick-start" style={navBtn}>Quick Start</Link>
        <Link to="/director/guide" style={navBtn}>Director Guide</Link>
      </p>

      {canCreate && (
      <div style={{
        marginBottom: 32,
        padding: 28,
        ...cardGlass,
        margin: '0 auto 32px',
        maxWidth: 600,
        overflow: 'hidden',
      }}>
        <h2 style={{ margin: '0 0 24px 0', fontFamily: "'Cormorant Garamond', serif", fontWeight: 700, color: '#fff', fontSize: 24 }}>Create new event</h2>
        <form onSubmit={handleCreate}>
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Event name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
              required
              placeholder="e.g. Miss Galaxy 2026"
              style={{ width: '100%', padding: '12px 18px', fontSize: 16, border: 'none', borderRadius: 999, background: '#fff', color: '#333', boxSizing: 'border-box' }}
            />
          </div>
          <div style={{ marginBottom: 20, minWidth: 0 }}>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Date</label>
            <div style={{ borderRadius: 999, background: '#fff', overflow: 'hidden' }}>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm(f => ({ ...f, date: e.target.value }))}
                required
                style={{ width: '100%', minWidth: 0, maxWidth: '100%', padding: '12px 18px', fontSize: 16, border: 'none', borderRadius: 0, background: 'transparent', color: '#333', boxSizing: 'border-box' }}
              />
            </div>
          </div>
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Location</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm(f => ({ ...f, location: e.target.value }))}
              required
              placeholder="e.g. Grand Ballroom, Atlanta GA"
              style={{ width: '100%', padding: '12px 18px', fontSize: 16, border: 'none', borderRadius: 999, background: '#fff', color: '#333', boxSizing: 'border-box' }}
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="ch-btn-dark"
          >
            {creating ? 'Creating…' : 'Create event'}
          </button>
        </form>
        {message && <p style={{ marginTop: 16, color: message.includes('Could not') ? '#f08a8a' : '#a8e6a8' }}>{message}</p>}
      </div>
      )}
      {!canCreate && (userDoc?.directorAccess === 'paid_one_time') && (
        <div style={{
          marginBottom: 32,
          padding: 24,
          ...cardGlass,
          maxWidth: 600,
          margin: '0 auto 32px',
        }}>
          <p style={{ margin: 0 }}>Pay-per-event allows one event at a time. Upgrade to monthly for unlimited events.</p>
          <DirectorUpgradePrompt title="Add more events" message="Upgrade to a monthly subscription for unlimited events." />
        </div>
      )}

      <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 700, color: gold, margin: '0 0 20px 0', fontSize: 22 }}>Your events</h2>
      {loading ? (
        <p style={{ color: 'rgba(255,255,255,0.85)' }}>Loading events…</p>
      ) : events.length === 0 ? (
        <p style={{ color: 'rgba(255,255,255,0.85)' }}>No events yet. Create one above.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', maxWidth: 600, margin: '0 auto' }}>
          {events.map((ev) => (
            <li key={ev.id} style={{ marginBottom: 12, width: '100%' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'stretch', justifyContent: 'center' }}>
                <button
                  onClick={() => navigate(`/director/event/${ev.id}`)}
                  style={{
                    flex: 1,
                    textAlign: 'left',
                    padding: 16,
                    background: 'linear-gradient(135deg, rgba(255,255,255,0.98) 0%, rgba(248,248,252,0.98) 100%)',
                    border: '1px solid rgba(201, 162, 39, 0.25)',
                    borderRadius: 12,
                    cursor: 'pointer',
                    color: '#2d1f4e',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                  }}
                >
                  <strong>{ev.name}</strong> — {ev.date} at {ev.location}
                </button>
                <button
                  onClick={() => navigate(`/director/event/${ev.id}/scores`)}
                  className="ch-btn"
                  style={{ padding: '0 22px', fontSize: 14, whiteSpace: 'nowrap' }}
                >
                  View scores
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <button
        onClick={() => signOut(auth)}
        style={{
          marginTop: 36,
          padding: '10px 24px',
          background: 'rgba(100, 80, 120, 0.6)',
          color: goldLight,
          border: `1px solid ${gold}`,
          borderRadius: 10,
          cursor: 'pointer',
          fontWeight: 500,
        }}
      >
        Sign out
      </button>
    </div>
  )
}
