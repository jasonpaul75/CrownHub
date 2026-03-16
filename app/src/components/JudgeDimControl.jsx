import { useState, useEffect } from 'react'

const STORAGE_KEY = 'judge-dim-level'
const LEVELS = [0, 20, 40, 60, 80] // overlay opacity in %

function getStoredLevel() {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    const n = parseInt(v, 10)
    if (!isNaN(n) && LEVELS.includes(n)) return n
  } catch (_) {}
  return 0
}

function saveLevel(level) {
  try {
    localStorage.setItem(STORAGE_KEY, String(level))
  } catch (_) {}
}

export default function JudgeDimControl() {
  const [level, setLevel] = useState(getStoredLevel)

  useEffect(() => {
    saveLevel(level)
  }, [level])

  function cycle() {
    const idx = LEVELS.indexOf(level)
    const next = idx >= LEVELS.length - 1 ? LEVELS[0] : LEVELS[idx + 1]
    setLevel(next)
  }

  return (
    <>
      {/* Dark overlay - dims the page */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background: '#000',
          opacity: level / 100,
          pointerEvents: 'none',
          zIndex: 9998,
        }}
      />
      {/* Control button */}
      <button
        type="button"
        onClick={cycle}
        title={`Brightness: ${100 - level}%. Click to change.`}
        style={{
          position: 'fixed',
          bottom: 16,
          right: 16,
          zIndex: 9999,
          padding: '8px 14px',
          fontSize: 13,
          background: 'rgba(0,0,0,0.7)',
          color: '#fff',
          border: 'none',
          borderRadius: 8,
          cursor: 'pointer',
          boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
        }}
      >
        Brightness: {100 - level}%
      </button>
    </>
  )
}
