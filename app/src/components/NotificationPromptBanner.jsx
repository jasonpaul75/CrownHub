/**
 * Notification permission prompt — shown when user is logged in and hasn't yet
 * granted/blocked notifications. Triggering on button click (user gesture) ensures
 * the browser will show the permission dialog.
 */
import { useState, useEffect } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from '../firebase'
import { registerForPush } from '../lib/fcm'
import { hasConsentDecision } from '../lib/cookieConsent'

const STORAGE_KEY = 'crownhub-notification-prompt-dismissed'

const bannerStyle = {
  position: 'fixed',
  bottom: 0,
  left: 0,
  right: 0,
  zIndex: 9999,
  padding: '14px 20px',
  paddingBottom: 'calc(14px + env(safe-area-inset-bottom))',
  background: 'linear-gradient(to top, rgba(15,10,26,0.98) 0%, rgba(25,15,45,0.95) 100%)',
  borderTop: '2px solid #c9a227',
  boxShadow: '0 -4px 20px rgba(0,0,0,0.3)',
  fontFamily: "'Outfit', sans-serif",
}

function shouldShowBanner(uid) {
  const effectiveUid = uid ?? auth.currentUser?.uid
  if (!effectiveUid) return false
  if (localStorage.getItem(STORAGE_KEY)) return false
  const vapid = import.meta.env.VITE_FCM_VAPID_KEY
  if (!vapid || String(vapid).trim().length < 10) return false
  if (!hasConsentDecision()) return false
  return true
}

export default function NotificationPromptBanner() {
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user && shouldShowBanner(user.uid)) setShow(true)
    })
    if (auth.currentUser && shouldShowBanner(auth.currentUser.uid)) setShow(true)
    return unsub
  }, [])

  async function handleEnable() {
    const uid = auth.currentUser?.uid
    if (!uid) return
    setLoading(true)
    try {
      await registerForPush(uid)
      setShow(false)
    } catch (e) {
      console.warn('Notification enable:', e.message)
    } finally {
      setLoading(false)
    }
  }

  function handleDismiss() {
    try {
      localStorage.setItem(STORAGE_KEY, Date.now().toString())
    } catch {}
    setShow(false)
  }

  if (!show) return null

  return (
    <div style={bannerStyle} role="dialog" aria-label="Enable notifications">
      <div style={{ maxWidth: 560, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <strong style={{ color: '#c9a227' }}>Get notified</strong>
          <span style={{ marginLeft: 6, color: 'rgba(255,255,255,0.95)', fontSize: 14 }}>
            Enable push notifications for bookings, messages, and event updates.
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10, flexShrink: 0 }}>
          <button
            type="button"
            onClick={handleEnable}
            disabled={loading}
            style={{
              padding: '10px 20px',
              background: '#c9a227',
              color: '#1a1428',
              border: 'none',
              borderRadius: 10,
              fontWeight: 600,
              cursor: loading ? 'wait' : 'pointer',
              fontSize: 14,
            }}
          >
            {loading ? 'Enabling…' : 'Enable'}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            style={{
              padding: '10px 16px',
              background: 'transparent',
              color: 'rgba(255,255,255,0.7)',
              border: 'none',
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  )
}
