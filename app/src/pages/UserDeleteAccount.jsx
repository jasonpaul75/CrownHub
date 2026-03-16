import { useNavigate } from 'react-router-dom'
import DeleteAccountSection from '../components/DeleteAccountSection'
import { cardGlass } from '../theme'

export default function UserDeleteAccount() {
  const navigate = useNavigate()

  return (
    <div style={{ padding: 24, maxWidth: 560, margin: '0 auto' }}>
      <button
        onClick={() => navigate(-1)}
        style={{
          padding: '8px 16px',
          background: 'rgba(255,255,255,0.2)',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.5)',
          borderRadius: 8,
          cursor: 'pointer',
          marginBottom: 24,
        }}
      >
        ← Back
      </button>
      <div style={{ ...cardGlass, padding: 24, borderRadius: 20 }}>
        <DeleteAccountSection />
      </div>
    </div>
  )
}
