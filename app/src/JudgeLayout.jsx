import { useState, useEffect } from 'react'
import { Outlet, useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { auth, db } from './firebase'

export default function JudgeLayout() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const [eventName, setEventName] = useState(null)

  useEffect(() => {
    if (!eventId) {
      setEventName(null)
      return
    }
    getDoc(doc(db, 'events', eventId))
      .then((snap) => setEventName(snap.exists() ? snap.data().name : null))
      .catch(() => setEventName(null))
  }, [eventId])

  const navLabel = eventName || (eventId ? 'Event' : 'Crown Hub')
  const barStyle = {
    position: 'sticky',
    top: 0,
    zIndex: 100,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 20px',
    background: 'rgba(26, 20, 46, 0.95)',
    borderBottom: '1px solid rgba(201, 162, 39, 0.3)',
    backdropFilter: 'blur(12px)',
  }
  const linkStyle = {
    color: '#e5c76b',
    fontWeight: 600,
    fontSize: 16,
    cursor: 'pointer',
    textDecoration: 'none',
    background: 'none',
    border: 'none',
    padding: 0,
  }
  const btnStyle = {
    padding: '8px 16px',
    background: 'rgba(255,255,255,0.15)',
    color: '#fff',
    border: '1px solid rgba(255,255,255,0.4)',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 14,
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        position: 'relative',
        backgroundColor: '#0f0a1a',
      }}
    >
      {/* Judge nav bar */}
      <nav style={barStyle} role="navigation" aria-label="Judge navigation">
        <button
          type="button"
          style={linkStyle}
          onClick={() => navigate('/judge')}
          aria-label="Back to judge home"
        >
          {navLabel}
        </button>
        <button type="button" onClick={() => signOut(auth)} style={btnStyle}>
          Sign out
        </button>
      </nav>

      {/* Crown Hub background with opacity */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundImage: 'url(/crown-hub-bg.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          opacity: 0.45,
          zIndex: 0,
          pointerEvents: 'none',
        }}
      />
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.25)', pointerEvents: 'none', zIndex: 0 }} />
      {/* Content above background */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <Outlet />
      </div>
    </div>
  )
}
