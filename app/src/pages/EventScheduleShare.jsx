import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { cardGlass } from '../theme'

const pageStyle = {
  minHeight: '100vh',
  backgroundImage: 'url(/app-bg.png)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundAttachment: 'fixed',
  color: '#fff',
  padding: 'clamp(12px, 4vw, 24px) clamp(12px, 3vw, 24px) 48px',
  boxSizing: 'border-box',
}

const overlayStyle = {
  minHeight: '100vh',
  background: 'linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.3) 40%, rgba(0,0,0,0.6) 100%)',
  margin: 0,
  padding: 'clamp(12px, 4vw, 24px) clamp(12px, 3vw, 24px) 48px',
  boxSizing: 'border-box',
}

const boxStyle = {
  width: '100%',
  maxWidth: 'min(720px, 95vw)',
  margin: '0 auto',
  padding: 'clamp(16px, 4vw, 40px) clamp(16px, 4vw, 40px)',
  ...cardGlass,
  borderRadius: 20,
  boxSizing: 'border-box',
  overflowWrap: 'break-word',
  wordBreak: 'break-word',
}

export default function EventScheduleShare({ eventId: eventIdProp }) {
  const { eventId: eventIdParam } = useParams()
  const eventId = eventIdProp ?? eventIdParam
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!eventId) {
      setError('Invalid event.')
      setLoading(false)
      return
    }
    getDoc(doc(db, 'events', eventId)).then((snap) => {
      if (!snap.exists()) {
        setError('Event not found.')
        setEvent(null)
      } else {
        setEvent({ id: snap.id, ...snap.data() })
        setError('')
      }
      setLoading(false)
    }).catch((err) => {
      setError(err?.message || 'Could not load event.')
      setLoading(false)
    })
  }, [eventId])

  if (loading) {
    return (
      <div style={pageStyle}>
        <div style={overlayStyle}>
          <div style={{ textAlign: 'center', padding: 'clamp(24px, 6vw, 48px)' }}>Loading schedule…</div>
        </div>
      </div>
    )
  }

  if (error || !event) {
    return (
      <div style={pageStyle}>
        <div style={overlayStyle}>
          <div style={{ maxWidth: 'min(480px, 95vw)', width: '100%', margin: '0 auto', textAlign: 'center', padding: 'clamp(24px, 6vw, 48px)' }}>
            <h1 style={{ marginBottom: 16 }}>Schedule</h1>
            <p style={{ opacity: 0.9, marginBottom: 24 }}>{error || 'Event not found.'}</p>
            <Link to="/" style={{ padding: '12px 24px', background: 'rgba(255,255,255,0.9)', color: '#1a1a2e', borderRadius: 10, textDecoration: 'none', fontWeight: 600 }}>Go to Crown Hub</Link>
          </div>
        </div>
      </div>
    )
  }

  const sections = event.scheduleSections && Array.isArray(event.scheduleSections) && event.scheduleSections.length > 0
    ? event.scheduleSections
    : (() => {
        const raw = (event.schedule || '').trim()
        if (!raw) return []
        const lines = raw.split('\n').map((s) => s.trim()).filter(Boolean)
        return lines.length > 0 ? [{ header: '', items: lines }] : []
      })()

  const hasSchedule = sections.some((s) => (s.header || '').trim() || (s.items || []).length > 0)

  return (
    <div style={pageStyle}>
      <div style={overlayStyle}>
        <div style={boxStyle}>
          {event.scheduleLogoUrl && (
            <div style={{ marginBottom: 24, textAlign: 'center' }}>
              <img
                src={event.scheduleLogoUrl}
                alt={`${event.name || 'Event'} logo`}
                style={{
                  maxWidth: '100%',
                  maxHeight: 160,
                  objectFit: 'contain',
                  display: 'block',
                  margin: '0 auto',
                }}
              />
            </div>
          )}
          <h1 style={{ margin: '0 0 8px 0', fontSize: 'clamp(1.25rem, 4vw, 2rem)', color: '#1a1a2e', overflowWrap: 'break-word', wordBreak: 'break-word' }}>{event.name}</h1>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)', fontSize: 'clamp(14px, 2.5vw, 15px)', overflowWrap: 'break-word', wordBreak: 'break-word' }}>
            {event.date && `${event.date}`}{event.location ? ` · ${event.location}` : ''}
          </p>
          <h2 style={{ margin: '24px 0 16px 0', fontSize: 'clamp(16px, 3.5vw, 18px)', color: 'rgba(255,255,255,0.95)', borderBottom: '2px solid rgba(255,255,255,0.3)', paddingBottom: 8 }}>Schedule</h2>
          {!hasSchedule ? (
            <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>No schedule posted yet.</p>
          ) : (
            <div style={{ margin: 0, overflowWrap: 'break-word', wordBreak: 'break-word' }}>
              {sections.map((sec, i) => (
                <div key={i} style={{ marginBottom: 24 }}>
                  {sec.header && <h3 style={{ margin: '0 0 8px 0', fontSize: 'clamp(15px, 3.5vw, 16px)', color: '#1a1a2e', fontWeight: 700 }}>{sec.header}</h3>}
                  <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8, color: 'rgba(255,255,255,0.95)', fontSize: 'clamp(14px, 2.5vw, 16px)' }}>
                    {(sec.items || []).map((item, j) => (
                      <li key={j} style={{ overflowWrap: 'break-word', wordBreak: 'break-word' }}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          <p style={{ marginTop: 32, marginBottom: 0, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
            <Link to="/" style={{ color: '#6b21a8', textDecoration: 'underline' }}>Crown Hub</Link> — Pageant Expressions
          </p>
        </div>
      </div>
    </div>
  )
}
