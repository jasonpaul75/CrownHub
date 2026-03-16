import { useState } from 'react'
import { Link } from 'react-router-dom'
import { gold, goldLight, cardGlass } from '../theme'

const topics = [
  {
    title: 'Creating your first event',
    content: 'From the Director Dashboard, fill in Event Name, Date, and Location, then click Create Event. You\'ll land on your event settings page.',
    link: '/director',
  },
  {
    title: 'Event setup (contestants, judges, areas)',
    content: 'Go to Event Management from your event. Add contestants manually or enable sign-up via the store. Add judges by name—each gets a scoring link. Add areas (Interview, Talent, Evening Gown, etc.) and set criteria for judges to score.',
    link: '/director',
  },
  {
    title: 'Event store & Stripe',
    content: 'In Event Settings → Event Store, enable the public store and connect Stripe. Copy the store link to share. Add merchandise, services, and enable contestant sign-up with optional entry fees.',
    link: '/director',
  },
  {
    title: 'Event tickets',
    content: 'In Event Store → Event Tickets, add ticket types (Main Event, VIP, etc.). Buyers receive QR codes by email. Use the Ticket Scanner in the app to validate at entry.',
    link: '/director',
  },
  {
    title: 'Judge stations',
    content: 'In the Judges section, click Copy Station Link for each judge. Open the link on their device (tablet or laptop)—no login required. Judges score each contestant by area.',
    link: '/director',
  },
  {
    title: 'Viewing scores & orders',
    content: 'View Scores shows results after judges submit. Use Judges Matrix and Raw Data for details. View Orders tracks store purchases and contestant sign-ups. Export CSV or print for records.',
    link: '/director',
  },
  {
    title: 'Quick Start & Director Guide',
    content: 'For step-by-step instructions, visit Quick Start or the full Director Guide from the dashboard.',
    link: '/director',
  },
]

export default function DirectorHelp() {
  const [expanded, setExpanded] = useState(null)

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 640, margin: '0 auto', textAlign: 'left', fontFamily: "'Outfit', sans-serif" }}>
      <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 700, color: gold, margin: '0 0 8px 0', fontSize: 'clamp(1.5rem, 4vw, 2rem)' }}>Help</h1>
      <p style={{ marginBottom: 24, color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>
        Topics to help you navigate Crown Hub and run your pageant.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {topics.map((t, i) => {
          const isOpen = expanded === i
          return (
            <div
              key={i}
              style={{
                ...cardGlass,
                padding: 0,
                borderRadius: 12,
                overflow: 'hidden',
                border: '1px solid rgba(201,162,39,0.3)',
              }}
            >
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : i)}
                style={{
                  width: '100%',
                  padding: 16,
                  background: 'none',
                  border: 'none',
                  color: '#fff',
                  fontSize: 16,
                  fontWeight: 600,
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                {t.title}
                <span style={{ fontSize: 20, color: gold }}>{isOpen ? '−' : '+'}</span>
              </button>
              {isOpen && (
                <div style={{ padding: '0 16px 16px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                  <p style={{ margin: '12px 0 0 0', color: 'rgba(255,255,255,0.9)', lineHeight: 1.6, fontSize: 15 }}>
                    {t.content}
                  </p>
                  <Link
                    to={t.link}
                    style={{
                      display: 'inline-block',
                      marginTop: 12,
                      color: goldLight,
                      fontSize: 14,
                      fontWeight: 500,
                      textDecoration: 'underline',
                    }}
                  >
                    Go to dashboard →
                  </Link>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div style={{ marginTop: 24, padding: 20, ...cardGlass, borderRadius: 12 }}>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>
          Need more help? <Link to="/director/contact" style={{ color: goldLight, fontWeight: 600, textDecoration: 'underline' }}>Contact Support</Link> with your question.
        </p>
      </div>

      <Link
        to="/director"
        style={{
          display: 'inline-block',
          padding: '10px 20px',
          background: 'rgba(100, 80, 120, 0.6)',
          color: goldLight,
          border: `1px solid ${gold}`,
          borderRadius: 10,
          textDecoration: 'none',
          fontWeight: 500,
          marginTop: 24,
        }}
      >
        ← Back to dashboard
      </Link>
    </div>
  )
}
