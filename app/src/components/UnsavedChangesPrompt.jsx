import { useRef, useEffect } from 'react'

/**
 * Modal prompt when navigation is blocked due to unsaved changes.
 * @param {{ blocker: { state: string, proceed: () => void, reset: () => void } }} props
 */
export default function UnsavedChangesPrompt({ blocker }) {
  const stayRef = useRef(null)
  useEffect(() => {
    if (blocker?.state === 'blocked') {
      stayRef.current?.focus()
    }
  }, [blocker?.state])

  if (!blocker || blocker.state !== 'blocked') return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="unsaved-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.6)',
        padding: 16,
      }}
      onClick={(e) => e.target === e.currentTarget && blocker.reset()}
    >
      <div
        style={{
          background: '#1a1428',
          border: '2px solid var(--ch-gold)',
          borderRadius: 16,
          padding: 24,
          maxWidth: 400,
          boxShadow: '0 0 24px rgba(201,162,39,0.3)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="unsaved-title" style={{ margin: '0 0 12px 0', color: '#fff', fontSize: 18 }}>
          Unsaved changes
        </h2>
        <p style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.9)', fontSize: 15, lineHeight: 1.5 }}>
          You have unsaved changes. Leave anyway?
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button
            ref={stayRef}
            type="button"
            onClick={() => blocker.reset()}
            className="ch-btn"
            style={{ padding: '10px 20px' }}
          >
            Stay
          </button>
          <button
            type="button"
            onClick={() => blocker.proceed()}
            style={{
              padding: '10px 20px',
              background: '#333',
              color: '#fff',
              border: '1px solid #555',
              borderRadius: 10,
              cursor: 'pointer',
            }}
          >
            Leave
          </button>
        </div>
      </div>
    </div>
  )
}
