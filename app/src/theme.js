/** Crown Hub global theme — gold, glassmorphism, regal aesthetic */

export const gold = '#c9a227'
export const goldLight = '#e5c76b'
export const goldDark = '#a67c00'
export const purpleDark = '#1a1428'
export const purpleMid = '#2d1f4e'
export const purpleGlass = 'rgba(60, 40, 80, 0.5)'
export const purpleGlassBorder = 'rgba(201, 162, 39, 0.3)'

export const fontSerif = "'Cormorant Garamond', serif"
export const fontSans = "'Outfit', sans-serif"

/** Glassmorphism card */
export const cardGlass = {
  background: purpleGlass,
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  borderRadius: 20,
  border: `1px solid ${purpleGlassBorder}`,
  color: '#fff',
}

/** Light card for content (dark text) */
export const cardLight = {
  background: 'linear-gradient(135deg, rgba(255,255,255,0.98) 0%, rgba(248,248,252,0.98) 100%)',
  border: `1px solid ${purpleGlassBorder}`,
  borderRadius: 16,
  color: purpleMid,
  boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
}

/** Primary button (light gold with dark gold outline) */
export const btnPrimary = {
  padding: '12px 28px',
  background: goldLight,
  color: purpleDark,
  border: `2px solid ${goldDark}`,
  borderRadius: 12,
  fontSize: 16,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: fontSans,
  textDecoration: 'none',
  display: 'inline-block',
}

/** Secondary button (light gold with dark gold outline) */
export const btnSecondary = {
  padding: '10px 22px',
  background: goldLight,
  color: purpleMid,
  border: `2px solid ${goldDark}`,
  borderRadius: 10,
  fontWeight: 500,
  cursor: 'pointer',
  textDecoration: 'none',
  display: 'inline-block',
  fontFamily: fontSans,
}

/** Danger button (red, for destructive actions) */
export const btnDanger = {
  padding: '8px 16px',
  background: '#c00',
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  cursor: 'pointer',
  fontSize: 14,
  fontWeight: 500,
}

/** Dark button (dark bg, gold border) */
export const btnDark = {
  padding: '12px 28px',
  background: purpleDark,
  color: '#fff',
  border: `2px solid ${gold}`,
  borderRadius: 10,
  fontWeight: 600,
  cursor: 'pointer',
  fontSize: 16,
}

/** Pill-shaped input */
export const inputPill = {
  width: '100%',
  padding: '12px 18px',
  fontSize: 16,
  border: 'none',
  borderRadius: 999,
  background: '#fff',
  color: '#333',
  boxSizing: 'border-box',
}

/** Heading style */
export const headingStyle = {
  fontFamily: fontSerif,
  fontWeight: 700,
  color: gold,
}
