import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { signOut } from 'firebase/auth'
import JudgeDimControl from '../components/JudgeDimControl'
import SkeletonLoader from '../components/SkeletonLoader'
import { cardGlass } from '../theme'

export default function Judge() {
  const navigate = useNavigate()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  const judgeEmail = auth.currentUser?.email?.toLowerCase()

  useEffect(() => {
    async function load() {
      if (!judgeEmail) {
        setLoading(false)
        return
      }
      try {
        const q = query(
          collection(db, 'events'),
          where('judgeEmails', 'array-contains', judgeEmail)
        )
        const snap = await getDocs(q)
        setEvents(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((ev) => !ev.disabled))
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [judgeEmail])

  const pageWrapper = { position: 'relative', minHeight: '100vh' }
  const bgLayer = {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundImage: 'url(/crown-hub-bg.png)',
    backgroundSize: '150%',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    opacity: 0.5,
    zIndex: 0,
  }
  const contentStyle = { position: 'relative', zIndex: 1, padding: 'clamp(12px, 4vw, 24px)', maxWidth: 600, width: '100%', margin: '0 auto', color: 'rgba(255,255,255,0.95)' }

  if (loading) return (
    <div style={pageWrapper}>
      <div style={bgLayer} />
      <div style={contentStyle}>
        <h1>Crown Hub — Judge</h1>
        <SkeletonLoader variant="event-card" />
        <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3].map((i) => <div key={i} className="ch-skeleton" style={{ height: 72, borderRadius: 16 }} />)}
        </div>
      </div>
      <JudgeDimControl />
    </div>
  )

  return (
    <div style={pageWrapper}>
      <div style={bgLayer} />
      <div style={contentStyle}>
      <h1>Crown Hub — Judge</h1>
      <p style={{ marginBottom: 24 }}>Your assigned events. Click an event to enter scores.</p>

      {events.length === 0 ? (
        <div style={{ padding: 32, textAlign: 'center', ...cardGlass, borderRadius: 20, maxWidth: 400, margin: '0 auto' }}>
          <p style={{ margin: '0 0 16px 0', fontSize: 16, color: 'rgba(255,255,255,0.9)' }}>
            No events assigned yet.
          </p>
          <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.75)' }}>
            Directors add judges in the event settings (Judging Setup). Ask the event director to add your email as a judge.
          </p>
        </div>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {events.map((ev) => (
            <li
              key={ev.id}
              onClick={() => navigate(`/judge/event/${ev.id}`)}
              className="ch-card-light"
              style={{ padding: 16, marginBottom: 12, cursor: 'pointer' }}
            >
              <strong>{ev.name}</strong>
              <br />
              <span style={{ fontSize: 14, opacity: 0.85 }}>{ev.date} · {ev.location || 'No location'}</span>
            </li>
          ))}
        </ul>
      )}

      <button
        onClick={() => signOut(auth)}
        className="ch-btn-dark"
        style={{ marginTop: 24 }}
      >
        Sign out
      </button>
      </div>
      <JudgeDimControl />
    </div>
  )
}
