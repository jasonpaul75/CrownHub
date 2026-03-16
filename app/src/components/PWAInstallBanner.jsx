/**
 * PWA install prompt banner.
 * Shows "Add to Home Screen" when the browser supports install and user hasn't dismissed.
 */
import { useState, useEffect, useRef } from 'react'

const STORAGE_KEY = 'crownhub-pwa-install-dismissed'

export default function PWAInstallBanner() {
  const [showBanner, setShowBanner] = useState(false)
  const [installing, setInstalling] = useState(false)
  const deferredPromptRef = useRef(null)

  useEffect(() => {
    // Already installed (standalone) or user dismissed recently
    if (typeof window === 'undefined') return
    if (window.matchMedia('(display-mode: standalone)').matches) return
    if (window.navigator.standalone) return // iOS Safari
    if (localStorage.getItem(STORAGE_KEY)) return

    const handler = (e) => {
      e.preventDefault()
      deferredPromptRef.current = e
      setShowBanner(true)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const handleInstall = () => {
    const promptEvent = deferredPromptRef.current
    if (!promptEvent) return
    // Must call prompt() synchronously within the user gesture (Chrome requirement)
    try {
      promptEvent.prompt()
    } catch (e) {
      console.warn('PWA install prompt:', e.message)
      setInstalling(false)
      return
    }
    setInstalling(true)
    promptEvent.userChoice.then(({ outcome }) => {
      if (outcome === 'accepted') setShowBanner(false)
      deferredPromptRef.current = null
    }).catch((e) => {
      console.warn('PWA install:', e.message)
    }).finally(() => {
      setInstalling(false)
    })
  }

  const handleDismiss = () => {
    setShowBanner(false)
    deferredPromptRef.current = null
    try {
      localStorage.setItem(STORAGE_KEY, Date.now().toString())
    } catch {}
  }

  if (!showBanner) return null

  const bannerStyle = {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 99998,
    padding: '12px 16px',
    paddingBottom: 'calc(12px + env(safe-area-inset-bottom))',
    background: 'linear-gradient(180deg, rgba(26,20,40,0.97) 0%, rgba(26,20,40,0.99) 100%)',
    borderTop: '1px solid rgba(201, 162, 39, 0.3)',
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
    boxShadow: '0 -4px 20px rgba(0,0,0,0.3)',
  }

  const btnStyle = {
    padding: '8px 16px',
    borderRadius: 8,
    border: '1px solid #c9a227',
    background: '#c9a227',
    color: '#1a1428',
    fontWeight: 600,
    cursor: installing ? 'wait' : 'pointer',
    whiteSpace: 'nowrap',
  }

  const dismissStyle = {
    padding: '6px 10px',
    background: 'transparent',
    border: 'none',
    color: 'rgba(255,255,255,0.7)',
    cursor: 'pointer',
    fontSize: 14,
  }

  return (
    <div style={bannerStyle} role="banner">
      <div style={{ flex: 1, minWidth: 0 }}>
        <strong style={{ color: '#c9a227' }}>Install Crown Hub</strong>
        <span style={{ marginLeft: 6, color: 'rgba(255,255,255,0.9)' }}>
          Add to home screen for quick access
        </span>
      </div>
      <button type="button" onClick={handleInstall} disabled={installing} style={btnStyle}>
        {installing ? 'Installing…' : 'Install'}
      </button>
      <button type="button" onClick={handleDismiss} style={dismissStyle} aria-label="Dismiss">
        Not now
      </button>
    </div>
  )
}
