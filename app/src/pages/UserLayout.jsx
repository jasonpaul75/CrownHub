import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import UserMenu from '../components/UserMenu'
import { UserMenuContext } from '../contexts/UserMenuContext'
import { CartProvider } from '../context/CartContext'
import { auth } from '../firebase'
import { registerForPush } from '../lib/fcm'
import NotificationPromptBanner from '../components/NotificationPromptBanner'

const hamburgerBtnStyle = {
  position: 'fixed',
  top: 'max(12px, env(safe-area-inset-top))',
  right: 'max(12px, env(safe-area-inset-right))',
  zIndex: 99999,
  minWidth: 48,
  minHeight: 48,
  width: 48,
  height: 48,
  padding: 0,
  background: 'rgba(100, 70, 140, 0.95)',
  border: '2px solid rgba(201,162,39,0.8)',
  borderRadius: 12,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#fff',
  WebkitTapHighlightColor: 'transparent',
  boxShadow: '0 2px 12px rgba(0,0,0,0.4)',
}

export default function UserLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const isProfileWithFeed = location.pathname.match(/^\/user\/profile\/[^/]+$/)
  const isSocialFeed = isProfileWithFeed
  const bgImage = isSocialFeed ? '/social-feed-bg.png' : '/user-landing-bg.png'

  useEffect(() => {
    const uid = auth.currentUser?.uid
    if (uid) registerForPush(uid)
  }, [])

  useEffect(() => {
    if (menuOpen) {
      const scrollY = window.scrollY
      document.body.style.position = 'fixed'
      document.body.style.top = `-${scrollY}px`
      document.body.style.left = '0'
      document.body.style.right = '0'
    } else {
      const scrollY = document.body.style.top
      document.body.style.position = ''
      document.body.style.top = ''
      document.body.style.left = ''
      document.body.style.right = ''
      if (scrollY) window.scrollTo(0, parseInt(scrollY || '0', 10) * -1)
    }
  }, [menuOpen])

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100vh',
        backgroundImage: `url(${bgImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundAttachment: 'fixed',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: 'clamp(12px, 4vw, 24px)',
        paddingTop: 'calc(60px + env(safe-area-inset-top))',
        color: '#fff',
      }}
    >
      {/* Hamburger menu button - fixed top-right */}
      <button
        type="button"
        onClick={() => setMenuOpen((o) => !o)}
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        style={hamburgerBtnStyle}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      <UserMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

      <UserMenuContext.Provider value={{ openMenu: () => setMenuOpen(true) }}>
        <CartProvider>
          <div style={{ maxWidth: 800, width: '100%', position: 'relative', zIndex: 1, pointerEvents: 'auto', paddingTop: 8 }}>
            <Outlet />
          </div>
        </CartProvider>
      </UserMenuContext.Provider>

      <NotificationPromptBanner />
    </div>
  )
}
