import { useNavigate, Link } from 'react-router-dom'
import { cardGlass, btnSecondary } from '../theme'

const box = { marginBottom: 24, padding: 24, ...cardGlass, borderRadius: 20, textAlign: 'left' }
const navBtn = { ...btnSecondary, fontSize: 14, padding: '8px 16px' }

export default function DirectorQuickStart() {
  const navigate = useNavigate()

  return (
    <div style={{ padding: 24, maxWidth: 720, margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <button onClick={() => navigate('/director')} style={navBtn}>
          ← Director dashboard
        </button>
        <Link to="/director/guide" style={{ ...navBtn, marginLeft: 8 }}>Full guide →</Link>
      </div>

      <h1 style={{ margin: '0 0 8px 0' }}>Quick Start</h1>
      <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>Minimal steps to get an event running with the store and scoring.</p>

      <div style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>1. Create event (2 min)</h2>
        <ol style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li>Sign in as director</li>
          <li>Create event: <strong>Name</strong>, <strong>Date</strong>, <strong>Location</strong>. Add Schedule from the event landing page.</li>
          <li>Click <strong>Create event</strong></li>
        </ol>
      </div>

      <div style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>2. Basic setup (5 min)</h2>
        <ul style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li><strong>Areas</strong> — Add competition areas (e.g. Interview, Talent)</li>
          <li><strong>Judges</strong> — Add judge names</li>
          <li><strong>Contestants</strong> — Add manually or use sign-up (step 4)</li>
        </ul>
      </div>

      <div style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>3. Enable store + Stripe (5 min)</h2>
        <ol style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li>In event settings → <strong>Event store</strong></li>
          <li>Check <strong>Enable public store</strong></li>
          <li>Click <strong>Connect Stripe</strong> → complete Stripe onboarding</li>
          <li>Click <strong>Copy link</strong> to get your store URL</li>
        </ol>
      </div>

      <div style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>4. (Optional) Contestant sign-up</h2>
        <ol style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li>In <strong>Event store</strong> → <strong>Contestant sign-up</strong></li>
          <li>Check <strong>Enable contestant sign-up</strong></li>
          <li>Set <strong>Entry fee</strong> (0 for free, or e.g. 25.00)</li>
          <li>Share the store link so people can sign up</li>
        </ol>
      </div>

      <div style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>5. (Optional) Merchandise & services</h2>
        <ul style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li><strong>Products</strong> — Add items (name, price, description)</li>
          <li><strong>Services</strong> — Add services (e.g. headshots, coaching)</li>
        </ul>
      </div>

      <div style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>6. Judge stations</h2>
        <ol style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li>In <strong>Judges</strong> section</li>
          <li>Click <strong>Copy station link</strong> for each judge</li>
          <li>Open links on judge devices (tablets/laptops)</li>
          <li>Judges score — no login needed</li>
        </ol>
      </div>

      <div style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>7. Scores</h2>
        <ul style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li>After judges submit, go to <strong>View scores</strong> on the Director dashboard</li>
          <li>Use <strong>Judges matrix</strong> and <strong>Raw data</strong> for details</li>
          <li><strong>Print / Save as PDF</strong> for records</li>
        </ul>
      </div>

      <div style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>8. Orders</h2>
        <ul style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li><strong>View orders</strong> from Event settings or Orders page</li>
          <li>Search, filter by date, export CSV, print</li>
        </ul>
      </div>

      <div style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>Checklist</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <tbody>
            <tr><td style={{ padding: '6px 0', borderBottom: '1px solid #eee' }}>☐ Create event</td></tr>
            <tr><td style={{ padding: '6px 0', borderBottom: '1px solid #eee' }}>☐ Add areas</td></tr>
            <tr><td style={{ padding: '6px 0', borderBottom: '1px solid #eee' }}>☐ Add judges</td></tr>
            <tr><td style={{ padding: '6px 0', borderBottom: '1px solid #eee' }}>☐ Enable store</td></tr>
            <tr><td style={{ padding: '6px 0', borderBottom: '1px solid #eee' }}>☐ Connect Stripe</td></tr>
            <tr><td style={{ padding: '6px 0', borderBottom: '1px solid #eee' }}>☐ Copy store link</td></tr>
            <tr><td style={{ padding: '6px 0', borderBottom: '1px solid #eee' }}>☐ Enable contestant sign-up (optional)</td></tr>
            <tr><td style={{ padding: '6px 0', borderBottom: '1px solid #eee' }}>☐ Add products/services (optional)</td></tr>
            <tr><td style={{ padding: '6px 0' }}>☐ Copy judge station links</td></tr>
          </tbody>
        </table>
      </div>

      <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
        Need more detail? <Link to="/director/guide" style={{ color: 'var(--ch-gold)', fontWeight: 600, textDecoration: 'underline' }}>See the full Director Guide →</Link>
      </p>
    </div>
  )
}
