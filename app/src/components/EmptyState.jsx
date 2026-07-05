/**
 * Reusable empty state for lists and content areas.
 * Supports: title, message (or submessage), icon, actionLabel + onAction (or action element).
 */
export default function EmptyState({ title, message, submessage, icon, actionLabel, onAction, action }) {
  const defaultIcon = (
    <svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5 }}>
      <circle cx="12" cy="12" r="10" />
      <path d="M8 12h8" />
    </svg>
  )
  const eventIcon = (
    <svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.6 }}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  )
  const postIcon = (
    <svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.6 }}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
  const displayIcon = icon === 'event' ? eventIcon : icon === 'post' ? postIcon : (icon ?? defaultIcon)
  return (
    <div
      style={{
        padding: 32,
        textAlign: 'center',
        color: 'rgba(255,255,255,0.9)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
        background: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        border: '1px dashed rgba(201,162,39,0.4)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.6)' }}>
        {displayIcon}
      </div>
      <p style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{title || message}</p>
      {(submessage || (title && message)) && <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>{submessage || message}</p>}
      {action ?? (actionLabel && onAction ? <button type="button" onClick={onAction} style={{ padding: '12px 24px', background: 'var(--ch-gold)', color: '#1a1428', borderRadius: 10, fontWeight: 600, border: 'none', cursor: 'pointer', fontSize: 15 }}>{actionLabel}</button> : null)}
    </div>
  )
}
