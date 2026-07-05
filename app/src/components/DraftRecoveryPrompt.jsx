/**
 * Banner prompting user to resume a saved draft.
 */
export default function DraftRecoveryPrompt({ onResume, onDiscard }) {
  return (
    <div
      role="alert"
      style={{
        padding: '12px 16px',
        marginBottom: 16,
        background: 'rgba(201, 162, 39, 0.2)',
        border: '1px solid var(--ch-gold)',
        borderRadius: 12,
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
      }}
    >
      <span>You have a saved draft. Resume editing?</span>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          onClick={onResume}
          className="ch-btn"
          style={{ padding: '8px 16px', fontSize: 14 }}
        >
          Resume
        </button>
        <button
          type="button"
          onClick={onDiscard}
          style={{
            padding: '8px 16px',
            fontSize: 14,
            background: 'transparent',
            border: '1px solid rgba(255,255,255,0.5)',
            color: '#fff',
            borderRadius: 10,
            cursor: 'pointer',
          }}
        >
          Discard
        </button>
      </div>
    </div>
  )
}
