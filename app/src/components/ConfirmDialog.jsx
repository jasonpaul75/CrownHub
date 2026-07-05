import { useFocusTrap } from '../hooks/useFocusTrap'

/**
 * Reusable confirmation dialog for destructive actions.
 * Traps focus, restores on close, Escape to cancel.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Remove',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  variant = 'danger', // 'danger' | 'warning'
}) {
  const containerRef = useFocusTrap(open, onCancel)
  if (!open) return null
  const isDanger = variant === 'danger'
  const confirmBg = isDanger ? '#c00' : '#b8860b'
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.6)',
        padding: 24,
      }}
      onClick={(e) => e.target === e.currentTarget && onCancel?.()}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        style={{
          background: 'rgba(26,20,40,0.98)',
          borderRadius: 16,
          padding: 24,
          maxWidth: 400,
          width: '100%',
          border: `2px solid ${isDanger ? 'rgba(200,80,80,0.5)' : 'rgba(201,162,39,0.5)'}`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="confirm-dialog-title" style={{ margin: '0 0 12px 0', color: '#fff', fontSize: 18 }}>{title}</h3>
        <p style={{ margin: '0 0 24px 0', color: 'rgba(255,255,255,0.9)', lineHeight: 1.5 }}>{message}</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onCancel}
            style={{
              padding: '10px 20px',
              background: 'rgba(255,255,255,0.15)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.3)',
              borderRadius: 10,
              cursor: 'pointer',
              fontSize: 15,
            }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm?.()}
            style={{
              padding: '10px 20px',
              background: confirmBg,
              color: '#fff',
              border: 'none',
              borderRadius: 10,
              cursor: 'pointer',
              fontSize: 15,
              fontWeight: 600,
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
