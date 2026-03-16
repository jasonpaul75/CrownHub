import { Link } from 'react-router-dom'
import { cardGlass, gold } from '../theme'

const pageStyle = {
  minHeight: '100vh',
  backgroundImage: 'url(/login-bg.png)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  padding: 'clamp(20px, 4vw, 40px)',
  color: '#fff',
}

const containerStyle = {
  maxWidth: 640,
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

const docLinkStyle = {
  display: 'block',
  padding: 16,
  marginBottom: 12,
  background: 'rgba(255,255,255,0.08)',
  border: '1px solid rgba(201,162,39,0.3)',
  borderRadius: 12,
  color: '#fff',
  textDecoration: 'none',
  transition: 'border-color 0.2s, background 0.2s',
}

export default function Legal() {
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/" style={backLinkStyle}>← Back to Crown Hub</Link>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Legal Documents
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 15, color: 'rgba(255,255,255,0.9)' }}>
          All legal documents for Crown Hub. Please review these before using the app.
        </p>

        <Link
          to="/terms"
          style={docLinkStyle}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.6)'; e.currentTarget.style.background = 'rgba(255,255,255,0.12)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.3)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
        >
          <strong style={{ color: gold }}>Terms of Service</strong>
          <div style={{ fontSize: 14, marginTop: 4, color: 'rgba(255,255,255,0.85)' }}>Rules and terms governing your use of Crown Hub</div>
        </Link>

        <Link
          to="/privacy"
          style={docLinkStyle}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.6)'; e.currentTarget.style.background = 'rgba(255,255,255,0.12)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.3)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
        >
          <strong style={{ color: gold }}>Privacy Policy</strong>
          <div style={{ fontSize: 14, marginTop: 4, color: 'rgba(255,255,255,0.85)' }}>How we collect, use, and protect your information</div>
        </Link>

        <Link
          to="/coppa"
          style={docLinkStyle}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.6)'; e.currentTarget.style.background = 'rgba(255,255,255,0.12)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.3)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
        >
          <strong style={{ color: gold }}>Children&apos;s Privacy / COPPA Notice</strong>
          <div style={{ fontSize: 14, marginTop: 4, color: 'rgba(255,255,255,0.85)' }}>Our practices regarding children under 13</div>
        </Link>

        <Link
          to="/age-rating"
          style={docLinkStyle}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.6)'; e.currentTarget.style.background = 'rgba(255,255,255,0.12)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.3)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
        >
          <strong style={{ color: gold }}>Age Rating &amp; Content Disclosure</strong>
          <div style={{ fontSize: 14, marginTop: 4, color: 'rgba(255,255,255,0.85)' }}>App store ratings, content summary, and age appropriateness</div>
        </Link>

        <Link
          to="/parental-consent"
          style={docLinkStyle}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.6)'; e.currentTarget.style.background = 'rgba(255,255,255,0.12)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.3)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
        >
          <strong style={{ color: gold }}>Parental Consent &amp; Minor Account Controls</strong>
          <div style={{ fontSize: 14, marginTop: 4, color: 'rgba(255,255,255,0.85)' }}>Policies for teen users and parental controls</div>
        </Link>

        <Link
          to="/beta-disclaimer"
          style={docLinkStyle}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.6)'; e.currentTarget.style.background = 'rgba(255,255,255,0.12)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.3)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
        >
          <strong style={{ color: gold }}>Beta / TestFlight / Early Access Disclaimer</strong>
          <div style={{ fontSize: 14, marginTop: 4, color: 'rgba(255,255,255,0.85)' }}>Terms for pre-release and beta testing participants</div>
        </Link>

        <Link
          to="/community"
          style={docLinkStyle}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.6)'; e.currentTarget.style.background = 'rgba(255,255,255,0.12)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.3)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
        >
          <strong style={{ color: gold }}>Community Guidelines</strong>
          <div style={{ fontSize: 14, marginTop: 4, color: 'rgba(255,255,255,0.85)' }}>Standards for respectful, appropriate conduct on the platform</div>
        </Link>

        <Link
          to="/refund"
          style={docLinkStyle}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.6)'; e.currentTarget.style.background = 'rgba(255,255,255,0.12)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.3)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
        >
          <strong style={{ color: gold }}>Refund Policy</strong>
          <div style={{ fontSize: 14, marginTop: 4, color: 'rgba(255,255,255,0.85)' }}>Refund terms for subscriptions, marketplace purchases, and event fees</div>
        </Link>

        <Link
          to="/eula"
          style={docLinkStyle}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.6)'; e.currentTarget.style.background = 'rgba(255,255,255,0.12)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.3)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
        >
          <strong style={{ color: gold }}>End-User License Agreement (EULA)</strong>
          <div style={{ fontSize: 14, marginTop: 4, color: 'rgba(255,255,255,0.85)' }}>Software license terms for the Crown Hub app</div>
        </Link>

        <Link
          to="/cookies"
          style={docLinkStyle}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.6)'; e.currentTarget.style.background = 'rgba(255,255,255,0.12)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.3)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
        >
          <strong style={{ color: gold }}>Cookie Policy</strong>
          <div style={{ fontSize: 14, marginTop: 4, color: 'rgba(255,255,255,0.85)' }}>How we use cookies and similar technologies</div>
        </Link>

        <Link
          to="/accessibility"
          style={docLinkStyle}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.6)'; e.currentTarget.style.background = 'rgba(255,255,255,0.12)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.3)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
        >
          <strong style={{ color: gold }}>Accessibility Statement</strong>
          <div style={{ fontSize: 14, marginTop: 4, color: 'rgba(255,255,255,0.85)' }}>Our commitment to accessibility and how to report issues</div>
        </Link>

        <Link
          to="/open-source"
          style={docLinkStyle}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.6)'; e.currentTarget.style.background = 'rgba(255,255,255,0.12)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(201,162,39,0.3)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
        >
          <strong style={{ color: gold }}>Open Source &amp; Third-Party Notices</strong>
          <div style={{ fontSize: 14, marginTop: 4, color: 'rgba(255,255,255,0.85)' }}>Attributions and license information for open-source components</div>
        </Link>

        <Link to="/" style={{ ...backLinkStyle, marginTop: 16 }}>← Back to Crown Hub</Link>
      </div>
    </div>
  )
}
