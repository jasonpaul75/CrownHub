import { useState } from 'react'
import { Link } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth, functions, httpsCallable } from '../firebase'
import { cardGlass, gold, btnPrimary, btnSecondary } from '../theme'

const pageStyle = {
  position: 'relative',
  minHeight: '100vh',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 24,
  color: '#fff',
}

const cardStyle = {
  maxWidth: 480,
  padding: 32,
  ...cardGlass,
  borderRadius: 20,
  textAlign: 'center',
}

export function CheckoutButtons() {
  const [loading, setLoading] = useState(null)
  const [error, setError] = useState('')
  const createCheckoutSession = httpsCallable(functions, 'createCheckoutSession')

  async function handleCheckout(mode) {
    setLoading(mode)
    setError('')
    try {
      const { data } = await createCheckoutSession({ origin: window.location.origin, mode })
      if (data?.url) window.location.href = data.url
      else setError('Could not start checkout.')
    } catch (e) {
      const msg = e?.message || e?.details || (e?.code === 'internal' ? 'Could not start checkout. Please try again or contact support.' : 'Something went wrong.')
      setError(msg)
    }
    setLoading(null)
  }

  const btnStyle = (primary) => ({
    ...(primary ? btnPrimary : { ...btnSecondary, background: 'rgba(255,255,255,0.2)', color: '#fff', border: '2px solid rgba(255,255,255,0.6)' }),
    cursor: loading ? 'not-allowed' : 'pointer',
    margin: '0 8px 8px 0',
  })

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', marginBottom: 8 }}>
        <button
          onClick={() => handleCheckout('subscription')}
          disabled={!!loading}
          style={btnStyle(true)}
        >
          {loading === 'subscription' ? 'Redirecting…' : 'Monthly subscription'}
        </button>
        <button
          onClick={() => handleCheckout('one_time')}
          disabled={!!loading}
          style={btnStyle(false)}
        >
          {loading === 'one_time' ? 'Redirecting…' : 'Pay per event'}
        </button>
      </div>
      {error && <p style={{ marginTop: 12, color: '#fca5a5', fontSize: 14 }}>{error}</p>}
    </>
  )
}

export function DirectorUpgradePrompt({ title = 'Upgrade to unlock event management', message }) {
  return (
    <div style={{ padding: 32, maxWidth: 480, margin: '0 auto', ...cardGlass, borderRadius: 20, textAlign: 'center' }}>
      <h2 style={{ marginBottom: 16, fontSize: 22, color: gold }}>{title}</h2>
      <p style={{ marginBottom: 24, lineHeight: 1.6, color: 'rgba(255,255,255,0.95)' }}>
        {message || 'Your director profile is active for the social community. Upgrade to a monthly subscription to create events, assign judges, and use live scoring.'}
      </p>
      <CheckoutButtons />
      <p style={{ marginTop: 16, fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>
        <Link to="/refund" style={{ color: gold, textDecoration: 'underline' }}>Refund Policy</Link>
      </p>
    </div>
  )
}

export default function DirectorPaywall() {
  return (
    <div style={pageStyle}>
      {/* Crown Hub branded background */}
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
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.25)',
        }}
      />
      <div style={{ position: 'relative', zIndex: 1 }}>
      <div style={cardStyle}>
        <h1 style={{ marginBottom: 16, fontSize: 28 }}>Director Portal</h1>
        <p style={{ marginBottom: 24, fontSize: 16, lineHeight: 1.6 }}>
          Unlock the director portal with a monthly subscription or a one-time pay-per-event purchase. Get full access to event management, judge assignments, live scoring, and more.
        </p>
        <p style={{ marginBottom: 24, fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          If you believe you should have access, please contact your administrator.
        </p>
        <CheckoutButtons />
        <p style={{ marginTop: 16, fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>
          By subscribing or purchasing, you agree to our{' '}
          <Link to="/refund" style={{ color: gold, textDecoration: 'underline' }}>Refund Policy</Link>.
        </p>
        <button
          onClick={() => signOut(auth)}
          className="ch-btn-secondary"
          style={{ marginTop: 16, color: '#fff', background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.5)' }}
        >
          Sign out
        </button>
      </div>
      </div>
    </div>
  )
}
