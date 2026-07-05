import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { signOut } from 'firebase/auth'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import { gold, goldLight, btnSecondary, cardGlass } from '../theme'
import EmptyState from '../components/EmptyState'

export default function Director() {
  const navigate = useNavigate()
  const { hasEventAccess, canCreate, userDoc } = useDirectorContext()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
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

      {message ? (
        <p role="alert" style={{ color: '#fecaca', margin: '0 0 16px 0', fontSize: 14 }}>{message}</p>
      ) : null}

      {canCreate && (
      <div style={{
        marginBottom: 32,
        padding: 28,
        ...cardGlass,
        margin: '0 auto 32px',
        maxWidth: 600,
        overflow: 'hidden',
      }}>
        <h2 style={{ margin: '0 0 16px 0', fontFamily: "'Cormorant Garamond', serif", fontWeight: 700, color: '#fff', fontSize: 24 }}>Create new event</h2>
        <p style={{ margin: '0 0 24px 0', color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>Use the guided setup wizard to create your event, add divisions, areas, and judges step by step.</p>
        <button
          onClick={() => navigate('/director/event/new/wizard')}
          className="ch-btn-dark"
        >
          Create event
        </button>
      </div>
      )}
      {!canCreate && (userDoc?.directorAccess === 'paid_one_time') && (
        <div id="director-upgrade" style={{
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
      {!canCreate && (userDoc?.directorAccess === 'free') && (
        <div id="director-upgrade" style={{
          marginBottom: 32,
          padding: 24,
          ...cardGlass,
          maxWidth: 600,
          margin: '0 auto 32px',
        }}>
          <p style={{ margin: 0 }}>Upgrade your account to create and manage events.</p>
          <DirectorUpgradePrompt title="Create events" message="Upgrade to start creating and managing events." />
        </div>
      )}

      <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 700, color: gold, margin: '0 0 20px 0', fontSize: 22 }}>Your events</h2>
      {loading ? (
        <p style={{ color: 'rgba(255,255,255,0.85)' }}>Loading events…</p>
      ) : events.length === 0 ? (
        <EmptyState
          icon="event"
          title="No events yet"
          message={canCreate ? "Create your first event above to get started managing judges, contestants, and scores." : "Upgrade your account to create events."}
          actionLabel={canCreate ? "Create event" : "Upgrade to create events"}
          onAction={canCreate
            ? () => navigate('/director/event/new/wizard')
            : () => document.getElementById('director-upgrade')?.scrollIntoView({ behavior: 'smooth' })
          }
        />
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
