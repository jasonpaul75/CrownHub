import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { sendPasswordResetEmail } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db, functions, httpsCallable } from '../firebase'
import { useDirectorContext } from '../DirectorContext'
import { CheckoutButtons } from './DirectorPaywall'
import DeleteAccountSection from '../components/DeleteAccountSection'
import { gold, goldLight, cardGlass, btnDanger } from '../theme'

export default function DirectorAccount() {
  const { userDoc } = useDirectorContext()
  const [privateProfile, setPrivateProfile] = useState(null)
  const [cancelling, setCancelling] = useState(false)
  const [cancelMessage, setCancelMessage] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')

  useEffect(() => {
    if (!auth.currentUser?.uid) return
    getDoc(doc(db, 'users', auth.currentUser.uid, 'private', 'profile')).then((snap) => {
      if (snap.exists()) setPrivateProfile(snap.data())
    }).catch(() => {})
  }, [])

  const access = userDoc?.directorAccess || 'free'
  const displayName = privateProfile
    ? [privateProfile.firstName, privateProfile.lastName].filter(Boolean).join(' ') || '—'
    : (userDoc?.firstName && userDoc?.lastName) ? [userDoc.firstName, userDoc.lastName].filter(Boolean).join(' ') : '—'
  const userEmail = auth.currentUser?.email
  const isOneTime = access === 'paid_one_time'
  const isSubscriber = access === 'paid'

  async function handleCancelSubscription() {
    if (!confirm('Cancel your monthly subscription? You will keep director access until the end of your current billing period (about 30 days after your last payment).')) return
    setCancelling(true)
    setCancelMessage('')
    try {
      const cancelSub = httpsCallable(functions, 'cancelDirectorSubscription')
      await cancelSub({})
      setCancelMessage('Subscription will cancel at the end of your billing period. You will retain access until then.')
    } catch (err) {
      setCancelMessage(err.message || 'Could not cancel. Please try again or contact support.')
    }
    setCancelling(false)
  }

  async function handleChangePassword() {
    setPasswordMessage('')
    if (!userEmail) {
      setPasswordMessage('No email on account. Password reset is not available.')
      return
    }
    try {
      await sendPasswordResetEmail(auth, userEmail)
      setPasswordMessage('Check your email for a link to reset your password.')
    } catch (err) {
      setPasswordMessage(err.message || 'Could not send reset email. Please try again.')
    }
  }

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 600, margin: '0 auto', textAlign: 'left', fontFamily: "'Outfit', sans-serif" }}>
      <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 700, color: gold, margin: '0 0 24px 0', fontSize: 'clamp(1.5rem, 4vw, 2rem)' }}>My Account</h1>
      <p style={{ marginBottom: 24, color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>
        Your director account status and billing options.
      </p>

      <div style={{ ...cardGlass, padding: 24, borderRadius: 16, marginBottom: 24 }}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: 18, color: '#fff' }}>Profile</h2>
        <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.9)' }}>
          <strong>Username:</strong> {userDoc?.username ? `@${userDoc.username}` : '—'}
        </p>
        <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.9)' }}>
          <strong>Name:</strong> {displayName}
        </p>
        <button
          type="button"
          onClick={handleChangePassword}
          className="ch-btn"
          style={{ padding: '10px 20px', fontSize: 14 }}
        >
          Change password
        </button>
        {passwordMessage && (
          <p style={{ marginTop: 12, color: passwordMessage.includes('Check your email') ? '#a8e6a8' : '#f08a8a', fontSize: 14 }}>{passwordMessage}</p>
        )}
      </div>

      <div style={{ ...cardGlass, padding: 24, borderRadius: 16, marginBottom: 24 }}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: 18, color: '#fff' }}>Billing</h2>
        <p style={{ margin: '0 0 16px 0', fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>
          <Link to="/refund" style={{ color: gold, textDecoration: 'underline' }}>Refund Policy</Link>
        </p>
        {access === 'free' && (
          <>
            <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
              You have a free director profile. Upgrade to create and manage events.
            </p>
            <CheckoutButtons />
          </>
        )}
        {isOneTime && (
          <>
            <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
              <strong>Pay-per-event:</strong> You can create and manage one event at a time. Pay again for each new event.
            </p>
            <div style={{ padding: 16, background: 'rgba(80,60,120,0.4)', borderRadius: 12, border: '1px solid rgba(201,162,39,0.4)' }}>
              <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)', fontSize: 15 }}>Upgrade to a monthly subscription for unlimited events.</p>
              <CheckoutButtons />
            </div>
          </>
        )}
        {isSubscriber && (
          <>
            <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
              <strong>Monthly subscription:</strong> Unlimited events, judges, and scoring.
            </p>
            <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>
              If you cancel, your director features will remain active until the end of your current billing period (about 30 days after your last payment). After that date, you will need to upgrade again to manage events.
            </p>
            <button
              onClick={handleCancelSubscription}
              disabled={cancelling}
              style={{ ...btnDanger, padding: '10px 20px' }}
            >
              {cancelling ? 'Processing…' : 'Cancel subscription'}
            </button>
            {cancelMessage && (
              <p style={{ marginTop: 16, color: cancelMessage.includes('Could not') ? '#f08a8a' : '#a8e6a8', fontSize: 14 }}>{cancelMessage}</p>
            )}
          </>
        )}
      </div>

      <DeleteAccountSection />

      <Link
        to="/director"
        style={{
          display: 'inline-block',
          padding: '10px 20px',
          background: 'rgba(100, 80, 120, 0.6)',
          color: goldLight,
          border: `1px solid ${gold}`,
          borderRadius: 10,
          textDecoration: 'none',
          fontWeight: 500,
          marginTop: 8,
        }}
      >
        ← Back to dashboard
      </Link>
    </div>
  )
}
