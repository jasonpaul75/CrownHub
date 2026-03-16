import { Link } from 'react-router-dom'
import { cardGlass, gold } from '../theme'

const pageStyle = {
  minHeight: '100vh',
  backgroundImage: 'url(/login-bg.png)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  padding: 'clamp(20px, 4vw, 40px)',
  color: '#fff',
}

const containerStyle = {
  maxWidth: 720,
  margin: '0 auto',
  padding: 'clamp(20px, 4vw, 32px)',
  ...cardGlass,
  borderRadius: 20,
  lineHeight: 1.7,
}

const backLinkStyle = {
  display: 'inline-block',
  marginBottom: 24,
  color: gold,
  textDecoration: 'none',
  fontSize: 14,
}

const sectionStyle = { marginBottom: 24 }
const linkStyle = { color: gold, textDecoration: 'underline' }

export default function AgeRatingContentDisclosure() {
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/legal" style={backLinkStyle}>← Back to Legal</Link>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Crown Hub Age Rating &amp; Content Disclosure Statement
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          Last Updated: March 11, 2026
        </p>

        <p style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.95)' }}>
          This Age Rating &amp; Content Disclosure Statement provides transparency about the age appropriateness of the Crown Hub mobile application (&quot;App&quot;) and describes the types of content and features users may encounter. It is intended to help parents, guardians, users, and app store reviewers understand the App&apos;s suitability for different age groups.
        </p>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Official Age Rating</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Apple App Store</strong> — Recommended age rating: 12+ (or 17+ if swimwear/evening gown photos are deemed suggestive in context)</li>
            <li><strong>Google Play Store</strong> — Content rating: Teen (or Mature 17+ depending on final review)</li>
            <li><strong>General Guidance</strong> — Crown Hub is not intended for children under 13. Users must be at least 13 years old to create an account and use the App.</li>
          </ul>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            The App has been submitted with these ratings based on its features and content. Final ratings are assigned by Apple and Google after review.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Content &amp; Feature Summary by Category</h2>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Common Content &amp; Themes</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Pageant-related photos and videos uploaded by contestants and users (including swimwear, evening gown, talent performances, casual/headshot images).</li>
            <li>Social feed posts, comments, and interactions among fans, contestants, judges, and directors.</li>
            <li>Marketplace listings for gowns, accessories, coaching services, headshots, and other pageant-related items/services.</li>
            <li>Real-time judging, scoring, and voting during live or virtual pageant events.</li>
            <li>Event descriptions, schedules, and results announcements.</li>
          </ul>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Potentially Sensitive Elements</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Mild Suggestive Themes</strong> — Photos may include contestants in standard pageant attire (swimwear, evening gowns, form-fitting costumes for talent). No nudity or explicit content is permitted (see <Link to="/community" style={linkStyle}>Community Guidelines</Link>).</li>
            <li><strong>User-Generated Content</strong> — Photos, comments, and posts are created by users and may occasionally include mild competition-related banter, celebration of appearance, or pageant &quot;drama&quot; (kept respectful per guidelines).</li>
            <li><strong>Competition &amp; Voting</strong> — Users (including teens) may judge or vote on contestants&apos; appearance, talent, poise, etc. Results are public within events.</li>
            <li><strong>Marketplace Transactions</strong> — Buying/selling of goods/services (e.g., gowns, coaching) may involve real-money payments.</li>
            <li><strong>Social Interaction</strong> — Public social feed and event-specific comments can include text, emojis, and images shared among community members.</li>
          </ul>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>What Is NOT Allowed</p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Nudity, pornography, explicit sexual content, graphic violence, hate speech, harassment, bullying, illegal activities, or exploitation of minors (strictly enforced per Community Guidelines). Content violating our policies is removed, and accounts may be suspended or terminated.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Age Appropriateness Guidance</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Under 13</strong> — Not permitted. No accounts allowed; App is not directed to children under 13 (see <Link to="/coppa" style={linkStyle}>Children&apos;s Privacy Policy / COPPA Notice</Link>).</li>
            <li><strong>Ages 13–17 (Teen)</strong> — Suitable with parental/guardian supervision recommended. Teens may participate as contestants, fans, or limited-role judges (if permitted by event directors). Exposure to pageant attire photos and social commentary is possible. Parental guidance advised for marketplace purchases and social interactions.</li>
            <li><strong>Ages 17+ (Adult)</strong> — Fully appropriate. All features (including director tools, marketplace buying/selling, judging) are available without restriction.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Parental Controls &amp; Safety Features</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Parents/guardians can request account deletion or data review for their teen (contact <a href="mailto:support@crownhub.app" style={linkStyle}>support@crownhub.app</a>).</li>
            <li>In-app reporting tools for inappropriate content.</li>
            <li>Directors set event-specific rules and moderate their own communities.</li>
            <li>No in-app advertising targeted to children; limited marketing features overall.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Compliance &amp; Updates</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            This disclosure aligns with app store guidelines, COPPA, CCPA/CPRA, GDPR (where applicable), and emerging state-level age-verification and accountability laws (e.g., Texas, Utah, Louisiana requirements for age signals and content ratings).
          </p>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            We may update this statement as features evolve or ratings change. Check the App or contact us for the latest version.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Contact Us</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Questions about age ratings, content, or suitability:
          </p>
          <p style={{ margin: '12px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            <strong>Email:</strong>{' '}
            <a href="mailto:support@crownhub.app?subject=Age%20Rating%20%26%20Content%20Inquiry" style={linkStyle}>support@crownhub.app</a>
          </p>
          <p style={{ margin: '8px 0 0 0', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>
            Subject: Age Rating &amp; Content Inquiry
          </p>
          <p style={{ margin: '8px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Crown Hub<br />
            Cleveland, Alabama, USA
          </p>
        </div>

        <p style={{ margin: '24px 0 0 0', color: 'rgba(255,255,255,0.95)', fontStyle: 'italic' }}>
          Crown Hub celebrates talent, confidence, and community in a positive, family-friendly way. We appreciate your trust and are committed to keeping the experience safe and appropriate for all users.
        </p>

        <Link to="/legal" style={{ ...backLinkStyle, marginTop: 32 }}>← Back to Legal</Link>
      </div>
    </div>
  )
}
