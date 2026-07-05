import { useState } from 'react'
import { Link } from 'react-router-dom'
import { hasConsentDecision, acceptAll, rejectNonEssential } from '../lib/cookieConsent'
import { initAnalyticsIfConsented } from '../firebase'
import { gold, goldLight } from '../theme'

const bannerStyle = {
  position: 'fixed',
  bottom: 0,
  left: 0,
  right: 0,
  zIndex: 10000,
  padding: 'clamp(16px, 4vw, 24px) clamp(16px, 4vw, 24px) calc(clamp(16px, 4vw, 24px) + env(safe-area-inset-bottom, 0px))',
  background: 'linear-gradient(to top, rgba(15,10,26,0.98) 0%, rgba(25,15,45,0.95) 100%)',
  borderTop: `2px solid ${gold}`,
  boxShadow: '0 -4px 24px rgba(0,0,0,0.3)',
  fontFamily: "'Outfit', sans-serif",
}

const textStyle = {
  color: 'rgba(255,255,255,0.95)',
  fontSize: 14,
  lineHeight: 1.5,
  margin: 0,
  maxWidth: 560,
}

const btnGroup = {
  display: 'flex',
  gap: 12,
  flexWrap: 'wrap',
  marginTop: 16,
}

const btnAccept = {
  padding: '10px 20px',
  background: gold,
  color: '#1a1428',
  border: 'none',
  borderRadius: 10,
  fontWeight: 600,
  cursor: 'pointer',
  fontSize: 14,
}

const btnReject = {
  padding: '10px 20px',
  background: 'transparent',
  color: goldLight,
  border: `2px solid ${gold}`,
  borderRadius: 10,
  fontWeight: 500,
  cursor: 'pointer',
  fontSize: 14,
}

export default function CookieConsentBanner() {
  const [dismissed, setDismissed] = useState(false)

  if (hasConsentDecision() || dismissed) return null

  function handleAccept() {
    acceptAll()
    initAnalyticsIfConsented().catch(() => {})
    setDismissed(true)
  }

  function handleReject() {
    rejectNonEssential()
    setDismissed(true)
  }

  return (
    <div style={bannerStyle} role="dialog" aria-label="Cookie consent">
      <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
        <p style={textStyle}>
          Crown Hub uses cookies and similar technologies to provide core functionality, improve performance, and personalize your experience.
          Essential cookies are always active. You may accept or reject non-essential tracking (analytics, functional, marketing).
          {' '}
          <Link to="/cookies" style={{ color: gold, textDecoration: 'underline' }}>Cookie Policy</Link>
          {' · '}
          <Link to="/privacy-settings" style={{ color: gold, textDecoration: 'underline' }}>Manage preferences</Link>
        </p>
        <div style={btnGroup}>
          <button type="button" onClick={handleAccept} style={btnAccept}>
            Accept all
          </button>
          <button type="button" onClick={handleReject} style={btnReject}>
            Reject non-essential
          </button>
        </div>
      </div>
    </div>
  )
}
