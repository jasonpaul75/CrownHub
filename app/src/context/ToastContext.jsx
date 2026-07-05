import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, opts = {}) => {
    const type = typeof opts === 'string' ? opts : (opts.type ?? 'success')
    const action = typeof opts === 'object' && opts?.action
    setToast({ message, type, action })
  }, [])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), toast.action ? 5000 : 3000)
    return () => clearTimeout(id)
  }, [toast])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '12px 24px',
            borderRadius: 12,
            background: toast.type === 'error' ? 'rgba(200, 60, 60, 0.95)' : 'rgba(34, 160, 80, 0.95)',
            color: '#fff',
            fontSize: 15,
            fontWeight: 500,
            boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
            zIndex: 10001,
            maxWidth: 'min(90vw, 360px)',
            textAlign: 'center',
            animation: 'toast-in 0.25s ease-out',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          <span>{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action?.onClick?.()
                setToast(null)
              }}
              style={{
                padding: '6px 14px',
                background: 'rgba(255,255,255,0.25)',
                border: '1px solid rgba(255,255,255,0.5)',
                borderRadius: 8,
                color: '#fff',
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  return ctx || { showToast: () => {} }
}
