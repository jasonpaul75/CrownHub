/**
 * Event readiness checklist — shows directors progress toward a complete event setup.
 */
export default function EventSetupChecklist({ event, contestants = [], judges = [], areas = [], divisions = [] }) {
  if (!event) return null

  const minScore = parseFloat(event?.scoringMin)
  const maxScore = parseFloat(event?.scoringMax)
  const scoringRangeSet = Number.isFinite(minScore) && Number.isFinite(maxScore) && minScore < maxScore

  const items = [
    { label: 'At least 1 contestant', done: contestants.length >= 1 },
    { label: 'At least 1 judge', done: judges.length >= 1 },
    { label: 'At least 1 area of competition', done: areas.length >= 1 },
    { label: 'Scoring range set', done: scoringRangeSet },
    { label: 'At least 1 division', done: divisions.length >= 1 },
  ]

  const doneCount = items.filter((i) => i.done).length
  const totalCount = items.length
  const progress = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0

  return (
    <div
      style={{
        padding: 16,
        background: 'rgba(0,0,0,0.25)',
        borderRadius: 12,
        border: '1px solid rgba(255,255,255,0.2)',
        marginBottom: 24,
      }}
    >
      <h3 style={{ margin: '0 0 12px 0', fontSize: 15, fontWeight: 600, color: '#fff' }}>Event readiness</h3>
      <div
        style={{
          height: 6,
          background: 'rgba(255,255,255,0.2)',
          borderRadius: 3,
          overflow: 'hidden',
          marginBottom: 12,
        }}
      >
        <div
          style={{
            width: `${progress}%`,
            height: '100%',
            background: progress === 100 ? 'rgba(34,197,94,0.8)' : 'rgba(201,162,39,0.6)',
            borderRadius: 3,
            transition: 'width 0.3s ease',
          }}
        />
      </div>
      <p style={{ margin: '0 0 12px 0', fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>
        {doneCount} of {totalCount} complete
      </p>
      <ul style={{ margin: 0, paddingLeft: 20, listStyle: 'none' }}>
        {items.map((item) => (
          <li
            key={item.label}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 6,
              fontSize: 14,
              color: item.done ? 'rgba(180,255,180,0.95)' : 'rgba(255,255,255,0.85)',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 20,
                height: 20,
                borderRadius: '50%',
                background: item.done ? 'rgba(34,197,94,0.5)' : 'transparent',
                border: item.done ? 'none' : '2px solid rgba(255,255,255,0.4)',
                flexShrink: 0,
                color: '#fff',
              }}
            >
              {item.done && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </span>
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
