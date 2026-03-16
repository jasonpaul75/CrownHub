import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { cardLight } from '../theme'

export default function RoleMissing() {
  return (
    <div style={{ maxWidth: 450, margin: '80px auto', padding: 32, ...cardLight, textAlign: 'center' }}>
      <h2 style={{ color: 'var(--ch-gold)', marginTop: 0 }}>Account setup incomplete</h2>
      <p style={{ lineHeight: 1.6 }}>
        Your account was created, but we couldn’t save or load your profile. This can happen if the database isn’t set up correctly.
      </p>
      <p style={{ lineHeight: 1.6, marginBottom: 24 }}>
        Please sign out and try signing up again. Make sure Firestore is in <strong>test mode</strong> so the app can write your profile.
      </p>
      <button onClick={() => signOut(auth)} className="ch-btn-dark">
        Sign out
      </button>
    </div>
  )
}
