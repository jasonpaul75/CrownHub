import { Outlet } from 'react-router-dom'

export default function JudgeLayout() {
  return (
    <div
      style={{
        minHeight: '100vh',
        position: 'relative',
        backgroundColor: '#0f0a1a',
      }}
    >
      {/* Crown Hub background with opacity */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundImage: 'url(/crown-hub-bg.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          opacity: 0.45,
          zIndex: 0,
          pointerEvents: 'none',
        }}
      />
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.25)', pointerEvents: 'none', zIndex: 0 }} />
      {/* Content above background */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <Outlet />
      </div>
    </div>
  )
}
