import { Outlet, Link, useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { gold, goldLight, btnSecondary } from '../theme'

export default function ContestantLayout() {
  const navigate = useNavigate()

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          background: 'rgba(26, 20, 40, 0.95)',
          backdropFilter: 'blur(12px)',
          borderBottom: `1px solid rgba(201, 162, 39, 0.3)`,
          padding: '12px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <Link
          to="/contestant"
          style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontWeight: 700,
            fontSize: 20,
            color: gold,
            textDecoration: 'none',
          }}
        >
          Crown Hub — Contestant
        </Link>
        <nav style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/contestant" style={{ ...btnSecondary, textDecoration: 'none', padding: '8px 16px', fontSize: 14 }}>
            My events
          </Link>
          <button
            onClick={() => {
              signOut(auth)
              navigate('/')
            }}
            style={{
              padding: '8px 16px',
              background: 'transparent',
              color: goldLight,
              border: `1px solid rgba(255,255,255,0.4)`,
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            Sign out
          </button>
        </nav>
      </header>
      <main style={{ flex: 1, padding: 'clamp(16px, 4vw, 32px)' }}>
        <Outlet />
      </main>
    </div>
  )
}
