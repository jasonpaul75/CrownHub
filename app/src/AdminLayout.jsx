import { Outlet, NavLink, Link, useLocation } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from './firebase'
import { gold, goldLight } from './theme'

const navItemStyle = (isActive) => ({
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '12px 16px',
  marginBottom: 4,
  borderRadius: 10,
  color: isActive ? goldLight : 'rgba(255,255,255,0.85)',
  background: isActive ? 'rgba(201,162,39,0.15)' : 'transparent',
  border: 'none',
  width: '100%',
  textAlign: 'left',
  cursor: 'pointer',
  fontSize: 15,
  fontWeight: isActive ? 600 : 500,
  textDecoration: 'none',
  fontFamily: 'inherit',
})

export default function AdminLayout() {
  const location = useLocation()
  const isUserDetail = location.pathname.match(/^\/admin\/user\/[^/]+$/)

  const navItems = [
    { to: '/admin', label: 'Dashboard', end: true },
    { to: '/admin#users', label: 'Users', end: false },
    { to: '/admin#reports', label: 'Reports', end: false },
    { to: '/admin#disputes', label: 'Disputes', end: false },
    { to: '/admin#events', label: 'Events', end: false },
    { to: '/admin#billing', label: 'Billing', end: false },
  ]

  const handleNavClick = (e, to) => {
    if (to.includes('#')) {
      e.preventDefault()
      const [path, hash] = to.split('#')
      if (path === '/admin' && location.pathname === '/admin') {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' })
        window.history.replaceState(null, '', to)
      } else {
        window.location.href = to
      }
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'linear-gradient(135deg, #1a1428 0%, #2d1f4e 100%)' }}>
      <aside
        style={{
          width: 240,
          flexShrink: 0,
          padding: '20px 0',
          borderRight: '1px solid rgba(201,162,39,0.25)',
          background: 'rgba(0,0,0,0.2)',
        }}
      >
        <div style={{ padding: '0 16px 20px', borderBottom: '1px solid rgba(255,255,255,0.15)', marginBottom: 16 }}>
          <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 700, color: gold, margin: '0 0 4px 0', fontSize: 20 }}>
            Crown Hub
          </h2>
          <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>Admin</span>
        </div>
        <nav style={{ padding: '0 12px' }} aria-label="Admin navigation">
          {navItems.map(({ to, label, end }) => {
            const hasHash = to.includes('#')
            const hashPart = hasHash ? to.split('#')[1] : null
            const isActive = end
              ? location.pathname === '/admin' && !location.hash
              : (location.pathname === '/admin' && location.hash === `#${hashPart}`) || (label === 'Users' && isUserDetail)
            const Comp = hasHash ? Link : NavLink
            const linkProps = hasHash ? { to } : { to: '/admin', end }
            return (
              <Comp
                key={to}
                {...linkProps}
                onClick={hasHash ? (e) => handleNavClick(e, to) : undefined}
                style={navItemStyle(isActive)}
              >
                {label === 'Dashboard' && (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="7" height="9" rx="1" />
                    <rect x="14" y="3" width="7" height="5" rx="1" />
                    <rect x="14" y="12" width="7" height="9" rx="1" />
                    <rect x="3" y="16" width="7" height="5" rx="1" />
                  </svg>
                )}
                {label === 'Users' && (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                )}
                {label === 'Reports' && (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                  </svg>
                )}
                {label === 'Disputes' && (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 8v4" />
                    <path d="M12 16h.01" />
                  </svg>
                )}
                {label === 'Events' && (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                )}
                {label === 'Billing' && (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                    <line x1="1" y1="10" x2="23" y2="10" />
                  </svg>
                )}
                {label}
              </Comp>
            )
          })}
        </nav>
        <div style={{ padding: '16px 12px 0', borderTop: '1px solid rgba(255,255,255,0.15)', marginTop: 16 }}>
          <button
            onClick={() => signOut(auth)}
            style={{
              ...navItemStyle(false),
              background: 'rgba(255,255,255,0.08)',
              marginBottom: 0,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Sign out
          </button>
        </div>
      </aside>
      <main style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        <Outlet />
      </main>
    </div>
  )
}
