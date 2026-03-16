import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  getConsentState,
  updateConsent,
  hasConsentDecision,
} from '../lib/cookieConsent'
import { initAnalyticsIfConsented } from '../firebase'
import { cardGlass, gold, goldLight } from '../theme'

const pageStyle = {
  minHeight: '100vh',
  backgroundImage: 'url(/login-bg.png)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  padding: 'clamp(20px, 4vw, 40px)',
  color: '#fff',
}

const containerStyle = {
  maxWidth: 600,
  margin: '0 auto',
  padding: 'clamp(20px, 4vw, 32px)',
  ...cardGlass,
  borderRadius: 20,
  lineHeight: 1.6,
}

const backLinkStyle = {
  display: 'inline-block',
  marginBottom: 24,
  color: gold,
  textDecoration: 'none',
  fontSize: 14,
}

const toggleRow = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '14px 0',
  borderBottom: '1px solid rgba(255,255,255,0.15)',
  gap: 16,
}

const toggle = {
  width: 48,
  height: 26,
  borderRadius: 13,
  background: 'rgba(255,255,255,0.2)',
  position: 'relative',
  cursor: 'pointer',
  flexShrink: 0,
}

const toggleOn = {
  ...toggle,
  background: gold,
}

const knob = {
  position: 'absolute',
  top: 3,
  left: 3,
  width: 20,
  height: 20,
  borderRadius: '50%',
  background: '#fff',
  transition: 'transform 0.2s',
}

const knobOn = {
  ...knob,
  transform: 'translateX(22px)',
}

export default function PrivacySettings() {
  const [state, setState] = useState(getConsentState())
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setState(getConsentState())
  }, [])

  function handleToggle(category) {
    const next = { ...state, [category]: !state[category] }
    setState(next)
    updateConsent(next)
    if (category === 'analytics' && next.analytics) {
      initAnalyticsIfConsented().catch(() => {})
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const hasDecided = hasConsentDecision()

  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/" style={backLinkStyle}>← Back to Crown Hub</Link>
        <p style={{ margin: '0 0 8px 0', fontSize: 14, color: 'rgba(255,255,255,0.7)' }}>
          <Link to="/legal" style={{ color: gold, textDecoration: 'underline' }}>Legal</Link>
          {' · '}
          <Link to="/cookies" style={{ color: gold, textDecoration: 'underline' }}>Cookie Policy</Link>
        </p>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Privacy &amp; Data
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 15, color: 'rgba(255,255,255,0.9)' }}>
          Manage your tracking and cookie preferences. Essential cookies (login, security) are always active and cannot be disabled.
        </p>

        {!hasDecided && (
          <p style={{ margin: '0 0 20px 0', padding: 16, background: 'rgba(201,162,39,0.15)', borderRadius: 12, border: '1px solid rgba(201,162,39,0.4)', color: goldLight }}>
            You haven&apos;t made a choice yet. Use the consent banner when it appears, or configure preferences below.
          </p>
        )}

        <div style={{ marginBottom: 24 }}>
          <div style={toggleRow}>
            <div>
              <strong style={{ color: '#fff' }}>Analytics</strong>
              <p style={{ margin: '4px 0 0 0', fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>
                Usage patterns, crashes, feature adoption
              </p>
            </div>
            <div
              role="switch"
              aria-checked={state.analytics}
              tabIndex={0}
              onClick={() => handleToggle('analytics')}
              onKeyDown={(e) => e.key === 'Enter' && handleToggle('analytics')}
              style={state.analytics ? toggleOn : toggle}
            >
              <span style={state.analytics ? knobOn : knob} />
            </div>
          </div>
          <div style={toggleRow}>
            <div>
              <strong style={{ color: '#fff' }}>Functional</strong>
              <p style={{ margin: '4px 0 0 0', fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>
                Remember preferences (event filters, notification settings)
              </p>
            </div>
            <div
              role="switch"
              aria-checked={state.functional}
              tabIndex={0}
              onClick={() => handleToggle('functional')}
              onKeyDown={(e) => e.key === 'Enter' && handleToggle('functional')}
              style={state.functional ? toggleOn : toggle}
            >
              <span style={state.functional ? knobOn : knob} />
            </div>
          </div>
          <div style={toggleRow}>
            <div>
              <strong style={{ color: '#fff' }}>Marketing</strong>
              <p style={{ margin: '4px 0 0 0', fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>
                In-app promotions, engagement measurement
              </p>
            </div>
            <div
              role="switch"
              aria-checked={state.marketing}
              tabIndex={0}
              onClick={() => handleToggle('marketing')}
              onKeyDown={(e) => e.key === 'Enter' && handleToggle('marketing')}
              style={state.marketing ? toggleOn : toggle}
            >
              <span style={state.marketing ? knobOn : knob} />
            </div>
          </div>
        </div>

        {saved && (
          <p style={{ margin: '0 0 16px 0', color: '#a8e6a8', fontSize: 14 }}>Preferences saved.</p>
        )}

        <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>
          Disabling non-essential tracking may limit personalized features. Read our{' '}
          <Link to="/cookies" style={{ color: gold, textDecoration: 'underline' }}>Cookie Policy</Link> for details.
        </p>

        <Link to="/legal" style={{ ...backLinkStyle, marginTop: 24 }}>← Back to Legal</Link>
      </div>
    </div>
  )
}
