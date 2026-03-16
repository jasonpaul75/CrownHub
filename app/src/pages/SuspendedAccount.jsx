import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { cardGlass } from '../theme'

const pageStyle = {
  minHeight: '100vh',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundImage: 'url(/app-bg.png)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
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

export default function SuspendedAccount({ userDoc }) {
  const reason = userDoc?.suspendedReason
  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        <h1 style={{ marginBottom: 16, fontSize: 28, color: 'var(--ch-gold)' }}>Account suspended</h1>
        <p style={{ marginBottom: 24, fontSize: 16, lineHeight: 1.6 }}>
          Your account has been suspended due to a policy violation.
          {reason && (
            <span style={{ display: 'block', marginTop: 12, fontSize: 14, opacity: 0.9 }}>
              Reason: {reason}
            </span>
          )}
          If you believe this is an error, please contact Crown Hub support.
        </p>
        <button onClick={() => signOut(auth)} className="ch-btn-secondary" style={{ color: '#fff', background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.5)' }}>
          Sign out
        </button>
      </div>
    </div>
  )
}
