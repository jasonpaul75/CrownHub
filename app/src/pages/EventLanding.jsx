import { useContext } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { auth } from '../firebase'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import { EventDetailContext } from '../EventDetailContext'
import { useToast } from '../context/ToastContext'
import EventSetupChecklist from '../components/EventSetupChecklist'

export default function EventLanding() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { hasEventAccess } = useDirectorContext()
  const { showToast } = useToast()
  const ctx = useContext(EventDetailContext)
  const event = ctx?.event
  const contestants = ctx?.contestants ?? []
  const judges = ctx?.judges ?? []
  const areas = ctx?.areas ?? []
  const divisions = ctx?.divisions ?? []

  if (!event) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Loading event…</div>
  if (!hasEventAccess) {
    return (
      <div style={{ padding: 24 }}>
        <button onClick={() => navigate('/director')} style={{ padding: '8px 16px', marginBottom: 24, background: '#f0f0f0', color: '#333', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
          ← Back to dashboard
        </button>
        <DirectorUpgradePrompt title="Upgrade to manage events" message="Upgrade to a monthly subscription to manage events, judges, and scoring." />
      </div>
    )
  }
  if (auth.currentUser?.uid !== event.directorId) {
    return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>You don&apos;t have access to this event.</div>
  }

  const iconSize = 28
  const cards = [
    {
      label: 'Event Management',
      path: 'management',
      bg: 'rgba(139,92,246,0.35)',
      glow: '0 0 24px rgba(99,102,241,0.5), inset 0 1px 0 rgba(255,255,255,0.2)',
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9" cy="7" r="4" />
          <path d="M3 21v-2a4 4 0 0 1 4-4h4" />
          <circle cx="16" cy="7" r="3" />
          <path d="M21 21v-2a3 3 0 0 0-3-3" />
        </svg>
      ),
    },
    {
      label: 'Judging Setup',
      path: 'judging',
      bg: 'rgba(236,72,153,0.35)',
      glow: '0 0 24px rgba(236,72,153,0.5), inset 0 1px 0 rgba(255,255,255,0.2)',
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      ),
    },
    {
      label: 'Event Store',
      path: 'store',
      bg: 'rgba(20,30,35,0.6)',
      glow: '0 0 24px rgba(249,115,22,0.5), inset 0 1px 0 rgba(255,255,255,0.1)',
      iconColor: '#f97316',
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      ),
    },
    {
      label: 'Results',
      path: 'scores',
      bg: 'rgba(59,130,246,0.35)',
      glow: '0 0 24px rgba(34,211,238,0.5), inset 0 1px 0 rgba(255,255,255,0.2)',
      iconColor: '#fbbf24',
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2z" />
        </svg>
      ),
    },
    {
      label: 'Event Social Profile',
      path: 'social',
      bg: 'rgba(201,162,39,0.35)',
      glow: '0 0 24px rgba(201,162,39,0.5), inset 0 1px 0 rgba(255,255,255,0.2)',
      iconColor: '#e5c76b',
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
    },
    {
      label: 'Messages',
      path: 'messages',
      bg: 'rgba(168,85,247,0.35)',
      glow: '0 0 24px rgba(168,85,247,0.5), inset 0 1px 0 rgba(255,255,255,0.2)',
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      label: 'Schedule',
      path: 'schedule',
      bg: 'rgba(34,197,94,0.35)',
      glow: '0 0 24px rgba(34,197,94,0.5), inset 0 1px 0 rgba(255,255,255,0.2)',
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      ),
    },
  ]

  const baseBtn = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
    maxWidth: 340,
    margin: '0 auto 14px',
    padding: 'clamp(14px, 4vw, 18px) clamp(20px, 5vw, 28px)',
    fontSize: 'clamp(16px, 4vw, 18px)',
    fontWeight: 600,
    color: '#fff',
    border: '1px solid rgba(255,255,255,0.25)',
    borderRadius: 14,
    cursor: 'pointer',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    transition: 'transform 0.15s, box-shadow 0.15s',
  }

  const eventUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/user/event/${eventId}`
  const copyEventLink = () => {
    navigator.clipboard.writeText(eventUrl).then(() => showToast('Event link copied!')).catch(() => {})
  }

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 440, margin: '0 auto', textAlign: 'center', color: '#fff', width: '100%' }}>
      <h1 style={{ marginBottom: 8, fontSize: 'clamp(1.5rem, 5vw, 2rem)', fontWeight: 600 }}>Welcome to {event.name}</h1>
      <p style={{ marginBottom: 12, opacity: 0.9, fontSize: 'clamp(14px, 2.5vw, 16px)' }}>{event.date && `${event.date}`}{event.location ? ` · ${event.location}` : ''}</p>

      <EventSetupChecklist
        event={event}
        contestants={contestants}
        judges={judges}
        areas={areas}
        divisions={divisions}
      />

      <button
        type="button"
        onClick={copyEventLink}
        style={{
          marginBottom: 36,
          padding: '8px 16px',
          fontSize: 14,
          background: 'rgba(255,255,255,0.15)',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.3)',
          borderRadius: 10,
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        Copy event link
      </button>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {cards.map((c) => (
          <button
            key={c.path}
            onClick={() => navigate(`/director/event/${eventId}/${c.path}`)}
            style={{
              ...baseBtn,
              background: c.bg,
              boxShadow: c.glow,
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'scale(1.02)'
              e.currentTarget.style.boxShadow = c.glow.replace('24px', '32px')
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'scale(1)'
              e.currentTarget.style.boxShadow = c.glow
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', color: c.iconColor || 'inherit' }}>{c.icon}</span>
            {c.label}
          </button>
        ))}
      </div>
    </div>
  )
}
