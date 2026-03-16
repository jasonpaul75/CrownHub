import { Link } from 'react-router-dom'
import { btnPrimary, btnSecondary, cardGlass } from '../theme'

const pageStyle = {
  minHeight: '100vh',
  backgroundImage: 'url(/landing-bg.png)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundAttachment: 'fixed',
  color: '#fff',
}

const overlayStyle = {
  minHeight: '100vh',
  background: 'linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.3) 40%, rgba(0,0,0,0.6) 100%)',
  padding: 'clamp(12px, 4vw, 24px) clamp(12px, 3vw, 20px) 48px',
}

const sectionStyle = {
  maxWidth: 720,
  width: '100%',
  margin: '0 auto 40px',
  padding: 'clamp(16px, 4vw, 28px) clamp(12px, 4vw, 24px)',
  ...cardGlass,
  borderRadius: 20,
}

export default function Landing() {
  return (
    <div style={pageStyle}>
      <div style={overlayStyle}>
        {/* Hero */}
        <div style={{ textAlign: 'center', padding: 'clamp(24px, 8vw, 48px) clamp(12px, 4vw, 20px) 56px' }}>
          <img src="/landing-header.png" alt="Crown Hub" style={{ maxWidth: 'min(100%, 480px)', width: 480, height: 'auto', display: 'block', margin: '0 auto 8px' }} />
          <p style={{ fontSize: 'clamp(16px, 4vw, 18px)', marginBottom: 36, opacity: 0.95 }}>
            Your crown-worthy hub for everything pageant
          </p>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 24 }}>
            <Link to="/login?signup=1&role=director" style={btnPrimary}>
              Director&apos;s Sign-Up
            </Link>
            <Link to="/login?signup=1&role=user" style={btnSecondary}>
              Fan, Attendee &amp; Contestant Sign-Up
            </Link>
            <Link to="/login?signup=1&role=vendor" style={btnSecondary}>
              Vendor Sign-Up
            </Link>
          </div>
          <Link to="/login" style={{ color: 'rgba(255,255,255,0.9)', fontSize: 14, textDecoration: 'underline' }}>
            Already have an account? Log in
          </Link>
        </div>

        {/* What Makes Crown Hub Special */}
        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 20px 0', fontSize: 24, color: 'var(--ch-gold)' }}>What Makes Crown Hub Special?</h2>
          <ul style={{ margin: 0, paddingLeft: 22, lineHeight: 1.9, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Vote for Viewer&apos;s Choice</strong> — Attendees, fans, and viewers cast real-time votes to crown the fan-favorite contestant. Your voice helps decide who wins the prestigious Viewer&apos;s Choice award!</li>
            <li><strong>Directors Judge Portal</strong> — A powerful, secure live scoring system that lets directors set up events, assign judges, and receive instant official results. Judges score in real time, scores are transmitted immediately, and everything is printable and auditable — giving directors full control and transparency.</li>
            <li><strong>Vendors Page</strong> — Connect directly with top pageant vendors: gown designers, makeup artists, photographers, coaches, jewelers, and more. Vendors can showcase services, list availability, and book directly through the app.</li>
            <li><strong>Pageant Marketplace</strong> — The one-stop shop for all things pageants: gowns, accessories, tiaras, sashes, headshots, coaching sessions, travel packages, beauty products, and custom services — everything contestants, directors, and fans need to shine.</li>
            <li><strong>Social Feed</strong> — Share moments, connect with fellow fans, contestants, directors, and vendors in a vibrant, supportive pageant community.</li>
            <li><strong>Photo Uploads &amp; Sharing</strong> — Contestants upload stunning professional and candid photos; fans, judges, and directors engage, comment, and share the best looks.</li>
            <li><strong>Pageant Database</strong> — Explore upcoming events, past results, contestant profiles, director pages, and vendor directories to stay informed and inspired.</li>
          </ul>
          <p style={{ margin: '20px 0 0 0', fontSize: 16, fontStyle: 'italic', color: 'rgba(255,255,255,0.9)' }}>
            It&apos;s more than an app — it&apos;s your crown-worthy hub for everything pageant!
          </p>
        </div>

        {/* For Directors: Maximize Profits & Streamline Your Events */}
        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 16px 0', fontSize: 24, color: 'var(--ch-gold)' }}>For Directors: Maximize Profits &amp; Streamline Your Events</h2>
          <p style={{ margin: '0 0 16px 0', lineHeight: 1.7, color: 'rgba(255,255,255,0.95)' }}>
            Crown Hub helps directors run smoother, more profitable pageants by:
          </p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, lineHeight: 1.8, color: 'rgba(255,255,255,0.95)' }}>
            <li>Streamlining event setup, judging, and results delivery</li>
            <li>Selling merchandise directly through the integrated Marketplace (gowns, sashes, programs, etc.)</li>
            <li>Offering Viewer&apos;s Choice voting — fan votes reduce chargebacks by giving attendees a meaningful, transparent role in the outcome</li>
            <li>Increasing overall revenue through vendor partnerships, ticket sales, and marketplace commissions — all while keeping operations secure and professional</li>
          </ul>
          <p style={{ margin: 0, fontSize: 16, fontStyle: 'italic', color: 'rgba(255,255,255,0.9)' }}>
            It&apos;s more than an app — it&apos;s your crown-worthy hub for everything pageant!
          </p>
          <div style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <Link to="/login?signup=1&role=director" style={{ ...btnPrimary, textDecoration: 'none' }}>
              Director&apos;s Sign-Up
            </Link>
            <Link to="/director/guide" style={btnSecondary}>
              See All Features
            </Link>
          </div>
        </div>

        {/* Get Started Today */}
        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 16px 0', fontSize: 24, color: 'var(--ch-gold)' }}>Get Started Today — It&apos;s Easy!</h2>
          <p style={{ margin: '0 0 12px 0', lineHeight: 1.7, color: 'rgba(255,255,255,0.95)' }}>
            Download the Crown Hub app from the App Store (iOS) or Google Play Store (Android).
          </p>
          <p style={{ margin: '0 0 12px 0', lineHeight: 1.7, color: 'rgba(255,255,255,0.95)' }}>
            Open the app and tap &quot;Sign Up&quot; or &quot;Create Account&quot;.
          </p>
          <p style={{ margin: '0 0 8px 0', lineHeight: 1.7, color: 'rgba(255,255,255,0.95)' }}>
            Choose your account type during registration:
          </p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, lineHeight: 1.8, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>I&apos;m a Pageant Director/Organizer</strong> → Select this option (unlock full event tools, marketplace selling, and Viewer&apos;s Choice management).</li>
            <li><strong>I&apos;m a Fan, Attendee, Contestant, Vendor, or Viewer</strong> → Select this for free access to voting, shopping, social feed, and more.</li>
          </ul>
          <p style={{ margin: '0 0 8px 0', lineHeight: 1.7, color: 'rgba(255,255,255,0.95)' }}>
            Your journey begins in just a few taps! 👑✨
          </p>
          <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>
            (If you run into any questions, our support team is just a tap away in the app.)
          </p>
          <div style={{ marginTop: 24, display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Link to="/login?signup=1&role=director" style={btnPrimary}>Director Sign-Up</Link>
            <Link to="/login?signup=1&role=user" style={btnSecondary}>Free Account Sign-Up</Link>
            <Link to="/login?signup=1&role=vendor" style={btnSecondary}>Vendor Sign-Up</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
