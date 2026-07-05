/**
 * Skip link for accessibility — allows keyboard/screen reader users to jump to main content.
 * Visually hidden until focused.
 */
const linkStyle = {
  position: 'absolute',
  left: '-9999px',
  top: 12,
  zIndex: 10002,
  padding: '12px 20px',
  background: 'var(--ch-gold)',
  color: '#1a1428',
  borderRadius: 10,
  fontWeight: 600,
  fontSize: 16,
  textDecoration: 'none',
  boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
}
const focusStyle = {
  left: 12,
  outline: '2px solid #fff',
  outlineOffset: 2,
}

export default function SkipLink() {
  return (
    <a
      href="#main"
      className="skip-link"
      style={linkStyle}
      onFocus={(e) => Object.assign(e.target.style, focusStyle)}
      onBlur={(e) => {
        e.target.style.left = '-9999px'
        e.target.style.outline = 'none'
      }}
    >
      Skip to main content
    </a>
  )
}
