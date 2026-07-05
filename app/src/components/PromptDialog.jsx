import { useState, useEffect } from 'react'
import { useFocusTrap } from '../hooks/useFocusTrap'

/**
 * Simple prompt dialog with input, Confirm, and Cancel.
 * Similar to window.prompt but styled to match the app.
 */
export default function PromptDialog({
  open,
  title,
  message,
  placeholder = '',
  defaultValue = '',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}) {
  const [value, setValue] = useState(defaultValue)
  const containerRef = useFocusTrap(open, onCancel)

  useEffect(() => {
    if (open) setValue(defaultValue)
  }, [open, defaultValue])

  if (!open) return null

  function handleConfirm() {
    onConfirm?.(value)
  }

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
        aria-labelledby="prompt-dialog-title"
        style={{
          background: 'rgba(26,20,40,0.98)',
          borderRadius: 16,
          padding: 24,
          maxWidth: 400,
          width: '100%',
          border: '2px solid rgba(201,162,39,0.5)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="prompt-dialog-title" style={{ margin: '0 0 12px 0', color: '#fff', fontSize: 18 }}>{title}</h3>
        {message && <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.9)', lineHeight: 1.5 }}>{message}</p>}
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleConfirm()
            if (e.key === 'Escape') onCancel?.()
          }}
          placeholder={placeholder}
          autoFocus
          style={{
            width: '100%',
            padding: 12,
            fontSize: 16,
            border: '1px solid rgba(255,255,255,0.3)',
            borderRadius: 10,
            background: 'rgba(255,255,255,0.1)',
            color: '#fff',
            marginBottom: 24,
            boxSizing: 'border-box',
          }}
        />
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
            onClick={handleConfirm}
            style={{
              padding: '10px 20px',
              background: '#b8860b',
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
