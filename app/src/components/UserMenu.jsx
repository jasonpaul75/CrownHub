import { Link, useLocation } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { gold, goldLight } from '../theme'
import { useUnreadNotificationCount } from '../hooks/useUnreadNotificationCount'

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

const badgeStyle = {
  marginLeft: 'auto',
  minWidth: 20,
  padding: '2px 6px',
  borderRadius: 10,
  background: gold,
  color: '#1a1428',
  fontSize: 12,
  fontWeight: 700,
}

export default function UserMenu({ open, onClose }) {
  const location = useLocation()
  const userId = auth.currentUser?.uid
  const unreadCount = useUnreadNotificationCount()

  const isActive = (path) => {
    if (path === '/user') return location.pathname === '/user'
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
          <span style={{ fontSize: 'clamp(13px, 3.5vw, 14px)', color: 'rgba(255,255,255,0.7)', marginLeft: 8 }}>User</span>
        </div>
        <Link
          to="/user"
          onClick={onClose}
          style={isActive('/user') && location.pathname === '/user' ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          Home
        </Link>
        <Link
          to="/user/browse"
          onClick={onClose}
          style={isActive('/user/browse') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          Browse events
        </Link>
        <Link
          to="/contestant"
          onClick={onClose}
          style={isActive('/contestant') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2c2 0 4 2 4 4v2h2c1 0 2 1 2 2v10H4V10c0-1 1-2 2-2h2V6c0-2 2-4 4-4z" />
            <path d="M8 8h8" />
          </svg>
          Contestant Portal
        </Link>
        <Link
          to="/user/messages"
          onClick={onClose}
          style={isActive('/user/messages') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          Messages
        </Link>
        <Link
          to="/user/leaderboard"
          onClick={onClose}
          style={isActive('/user/leaderboard') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6" y1="20" x2="6" y2="14" />
          </svg>
          Fan Leaderboards
        </Link>
        <Link
          to="/user/database"
          onClick={onClose}
          style={isActive('/user/database') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <ellipse cx="12" cy="5" rx="9" ry="3" />
            <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
            <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
          </svg>
          Pageant Database
        </Link>
        <Link
          to="/user/marketplace"
          onClick={onClose}
          style={isActive('/user/marketplace') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
          Marketplace
        </Link>
        <Link
          to="/user/bookings"
          onClick={onClose}
          style={isActive('/user/bookings') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          My Bookings
        </Link>
        <Link
          to="/user/orders"
          onClick={onClose}
          style={isActive('/user/orders') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
          Orders
        </Link>
        <Link
          to="/user/notifications"
          onClick={onClose}
          style={isActive('/user/notifications') ? activeLinkStyle : linkStyle}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          Notifications
          {unreadCount > 0 && (
            <span style={badgeStyle} aria-label={`${unreadCount} unread`}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>
        {userId && (
          <Link
            to={`/user/profile/${userId}`}
            onClick={onClose}
            style={isActive(`/user/profile/${userId}`) ? activeLinkStyle : linkStyle}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            My Profile
          </Link>
        )}
        {userId && (
          <Link
            to="/user/delete-account"
            onClick={onClose}
            style={isActive('/user/delete-account') ? activeLinkStyle : linkStyle}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <line x1="10" y1="11" x2="10" y2="17" />
              <line x1="14" y1="11" x2="14" y2="17" />
            </svg>
            Delete Account
          </Link>
        )}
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
        <div style={{ flex: 1 }} />
        <button
          type="button"
          onClick={() => { onClose(); signOut(auth) }}
          style={{
            ...linkStyle,
            width: '100%',
            textAlign: 'left',
            background: 'none',
            border: 'none',
            borderLeft: '3px solid transparent',
            cursor: 'pointer',
            fontFamily: 'inherit',
            fontSize: 'clamp(15px, 4vw, 16px)',
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          Sign out
        </button>
      </div>
    </>
  )
}
