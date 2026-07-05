import { Link, useLocation } from 'react-router-dom'
import { gold, goldLight } from '../theme'
import { useDirectorContext } from '../DirectorContext'
import { auth } from '../firebase'

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.5)',
  zIndex: 9998,
  WebkitTapHighlightColor: 'transparent',
  touchAction: 'manipulation',
}

const drawerStyle = {
  position: 'fixed',
  top: 0,
  left: 0,
  bottom: 0,
  width: 280,
  maxWidth: 'min(280px, 90vw)',
  minWidth: 260,
  background: 'linear-gradient(180deg, rgba(40,25,60,0.98) 0%, rgba(25,15,45,0.98) 100%)',
  borderRight: '1px solid rgba(201,162,39,0.4)',
  boxShadow: '4px 0 24px rgba(0,0,0,0.3)',
  zIndex: 9999,
  display: 'flex',
  flexDirection: 'column',
  padding: 'max(24px, env(safe-area-inset-top)) 0 max(24px, env(safe-area-inset-bottom)) 0',
  paddingLeft: 'max(0px, env(safe-area-inset-left))',
  overflowY: 'auto',
  WebkitOverflowScrolling: 'touch',
}

const linkStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '16px 20px',
  minHeight: 48,
  color: 'rgba(255,255,255,0.95)',
  textDecoration: 'none',
  borderLeft: '3px solid transparent',
  transition: 'all 0.2s',
  WebkitTapHighlightColor: 'transparent',
  fontSize: 'clamp(15px, 4vw, 16px)',
}

const activeLinkStyle = {
  ...linkStyle,
  borderLeftColor: gold,
  color: goldLight,
  background: 'rgba(201,162,39,0.1)',
}

export default function DirectorMenu({ open, onClose }) {
  const location = useLocation()
  const { userDoc } = useDirectorContext()

  const isActive = (path) => {
    if (path === '/director') return location.pathname === '/director'
    return location.pathname.startsWith(path)
  }

  return (
    <>
      {open && (
        <div
          role="button"
          tabIndex={0}
          onClick={onClose}
          onKeyDown={(e) => e.key === 'Escape' && onClose()}
          style={overlayStyle}
          aria-label="Close menu"
        />
      )}
      <div
        style={{
          ...drawerStyle,
          transform: open ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.25s ease',
        }}
      >
        <div style={{ padding: '0 20px 20px max(20px, env(safe-area-inset-left))', borderBottom: '1px solid rgba(255,255,255,0.15)', marginBottom: 16, flexShrink: 0 }}>
          <span style={{ fontSize: 'clamp(16px, 4.5vw, 18px)', fontWeight: 600, color: gold }}>Crown Hub</span>
          <span style={{ fontSize: 'clamp(13px, 3.5vw, 14px)', color: 'rgba(255,255,255,0.7)', marginLeft: 8 }}>Director</span>
        </div>
        <Link
          to="/director"
          onClick={onClose}
          style={isActive('/director') && location.pathname === '/director' ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          Dashboard
        </Link>
        <Link
          to="/director/account"
          onClick={onClose}
          style={isActive('/director/account') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          My Account
        </Link>
        {(userDoc?.directorAccess === 'paid' || userDoc?.directorAccess === 'free') && (
          <Link
            to={`/director/profile/${auth.currentUser?.uid ?? ''}`}
            onClick={onClose}
            style={isActive('/director/profile') ? activeLinkStyle : linkStyle}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            My Profile
          </Link>
        )}
        <Link
          to="/director/messages"
          onClick={onClose}
          style={isActive('/director/messages') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
            <polyline points="22,6 12,13 2,6" />
          </svg>
          Messages
        </Link>
        <Link
          to="/director/help"
          onClick={onClose}
          style={isActive('/director/help') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          Help
        </Link>
        <Link
          to="/director/contact"
          onClick={onClose}
          style={isActive('/director/contact') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
            <polyline points="22,6 12,13 2,6" />
          </svg>
          Contact Support
        </Link>
        <Link
          to="/privacy-settings"
          onClick={onClose}
          style={isActive('/privacy-settings') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          Privacy &amp; Data
        </Link>
        <Link
          to="/legal"
          onClick={onClose}
          style={isActive('/legal') || isActive('/terms') || isActive('/privacy') || isActive('/coppa') || isActive('/age-rating') || isActive('/parental-consent') || isActive('/beta-disclaimer') || isActive('/community') || isActive('/refund') || isActive('/eula') || isActive('/cookies') || isActive('/accessibility') || isActive('/open-source') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
          Legal
        </Link>
      </div>
    </>
  )
}
