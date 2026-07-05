/**
 * Reusable skeleton loader for loading states.
 * Use lines/cards variants for list or card layouts.
 */
export default function SkeletonLoader({ variant = 'generic', lines = 3 }) {
  const base = {
    background: 'linear-gradient(90deg, rgba(255,255,255,0.08) 25%, rgba(255,255,255,0.15) 50%, rgba(255,255,255,0.08) 75%)',
    backgroundSize: '200% 100%',
    animation: 'skeleton-shimmer 1.5s ease-in-out infinite',
    borderRadius: 8,
  }

  if (variant === 'card') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 400, margin: '0 auto' }}>
        {[1, 2, 3].map((i) => (
          <div key={i} style={{ ...base, height: 80, borderRadius: 16 }} />
        ))}
      </div>
    )
  }

  if (variant === 'list') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} style={{ ...base, height: 56, width: i === 0 ? '100%' : i === 1 ? '85%' : '70%' }} />
        ))}
      </div>
    )
  }

  if (variant === 'event-card') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16 }}>
        <div style={{ ...base, height: 24, width: '80%' }} />
        <div style={{ ...base, height: 16, width: '60%' }} />
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
      <div style={{ ...base, height: 24, width: 120 }} />
      <div style={{ ...base, height: 16, width: 200 }} />
    </div>
  )
}
