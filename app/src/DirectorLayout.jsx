import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

const hamburgerBtnStyle = {
  position: 'fixed',
  top: 'max(12px, env(safe-area-inset-top))',
  left: 'max(12px, env(safe-area-inset-left))',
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
import { collection, query, where, getDocs } from 'firebase/firestore'
import { auth, db } from './firebase'
import { DirectorContext } from './DirectorContext'
import DirectorMenu from './components/DirectorMenu'
import NotificationPromptBanner from './components/NotificationPromptBanner'

export default function DirectorLayout({ userDoc }) {
  const [eventsCount, setEventsCount] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const uid = auth.currentUser?.uid
  const location = useLocation()

  useEffect(() => {
    if (userDoc?.directorAccess !== 'paid_one_time' || !uid) return
    let mounted = true
    const q = query(collection(db, 'events'), where('directorId', '==', uid))
    getDocs(q).then((snap) => {
      if (mounted) {
        const count = snap.docs.filter((d) => !d.data().disabled).length
        setEventsCount(count)
      }
    })
    return () => { mounted = false }
  }, [userDoc?.directorAccess, uid, location.pathname])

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

  const hasEventAccess =
    userDoc?.directorAccess === 'free' ||
    userDoc?.directorAccess === 'paid' ||
    (userDoc?.directorAccess === 'paid_one_time' && eventsCount <= 1)

  const canCreate =
    userDoc?.directorAccess === 'free' ||
    userDoc?.directorAccess === 'paid' ||
    (userDoc?.directorAccess === 'paid_one_time' && eventsCount < 1)

  return (
    <DirectorContext.Provider value={{ userDoc, hasEventAccess, canCreate }}>
    <div
      style={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        padding: 'clamp(12px, 4vw, 24px)',
        paddingTop: 'calc(60px + env(safe-area-inset-top))',
        color: '#fff',
      }}
    >
      {/* Hamburger menu button - fixed top-left */}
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

      <DirectorMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

      {/* Crown Hub branded background with opacity */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'url(/crown-hub-bg.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
          opacity: 0.45,
        }}
      />
      {/* Dark overlay for content readability */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.25)',
        }}
      />
      <div style={{ position: 'relative', zIndex: 1, maxWidth: 1200, width: '100%', paddingTop: 8 }}>
        <Outlet />
      </div>
      <NotificationPromptBanner />
    </div>
    </DirectorContext.Provider>
  )
}
