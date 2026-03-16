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

export default function ParentalConsentMinorControls() {
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/legal" style={backLinkStyle}>← Back to Legal</Link>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Crown Hub Parental Consent &amp; Minor Account Controls Notice
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          Last Updated: March 11, 2026
        </p>

        <p style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.95)' }}>
          Crown Hub welcomes teen participants (ages 13–17) in the pageant community as contestants, fans, attendees, or limited-role users (e.g., voting in events where permitted by directors). We are committed to protecting the safety, privacy, and well-being of minors while using the App. This notice explains our policies regarding accounts for users under 18, parental involvement, and controls available for minors.
        </p>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>1. Age Requirements &amp; Account Creation</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Users must be at least 13 years old to create an account and use Crown Hub.</li>
            <li>Users ages 13–17 are considered minors under U.S. law and may be subject to additional state-specific requirements.</li>
            <li>During signup, all users must confirm they meet the minimum age requirement (13+). We do not allow users under 13 to register (see our <Link to="/coppa" style={linkStyle}>Children&apos;s Privacy Policy / COPPA Notice</Link>).</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>2. Parental Consent &amp; Awareness</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            While Crown Hub does not currently require verifiable parental consent for users ages 13–17 (as the App is not directed to children under 13 and complies with COPPA thresholds), we strongly encourage parents and legal guardians to:
          </p>
          <ul style={{ margin: '12px 0 0 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Be aware of and supervise their teen&apos;s use of the App.</li>
            <li>Review the App&apos;s <Link to="/privacy" style={linkStyle}>Privacy Policy</Link>, <Link to="/community" style={linkStyle}>Community Guidelines</Link>, <Link to="/terms" style={linkStyle}>Terms of Service</Link>, and <Link to="/age-rating" style={linkStyle}>Age Rating &amp; Content Disclosure Statement</Link> together with their teen.</li>
            <li>Discuss appropriate online behavior, sharing of photos/personal information, interactions in the social feed, participation in judging/voting, and any marketplace purchases.</li>
          </ul>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Parents/guardians may contact us at any time to:
          </p>
          <ul style={{ margin: '8px 0 0 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Request information about their teen&apos;s account activity.</li>
            <li>Ask us to restrict or delete their teen&apos;s account.</li>
            <li>Report concerns about content or interactions.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>3. Minor Account Controls &amp; Restrictions</h2>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Account-Level Controls</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Teens can manage privacy settings in the App (e.g., who can see their profile, posts, or photos; notification preferences).</li>
            <li>Option to make social feed posts visible only to approved followers or event participants (where supported).</li>
            <li>Ability to report/block other users and flag inappropriate content.</li>
          </ul>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Feature-Specific Restrictions</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Marketplace Purchases</strong> — Teens may browse the marketplace but are restricted from completing purchases without a linked payment method approved by a parent/guardian (Stripe requires adult payment instruments for most transactions).</li>
            <li><strong>Director Access</strong> — Only users 18+ may subscribe or pay for director tools (monthly subscription or pay-per-event). Teens cannot create or manage events.</li>
            <li><strong>Photo &amp; Content Uploads</strong> — Uploaded photos (e.g., contestant headshots, talent videos) are subject to Community Guidelines and may be moderated/removed if inappropriate. Teens should only upload content they are comfortable sharing publicly within events.</li>
            <li><strong>Judging &amp; Voting</strong> — Teens may participate in public judging/voting where event directors allow it, but results are moderated for fairness and appropriateness.</li>
          </ul>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Parental Intervention Options</p>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}>
            Parents can request account deletion or data access/review by emailing <a href="mailto:support@crownhub.app" style={linkStyle}>support@crownhub.app</a> with verifiable proof of guardianship (e.g., government ID showing relationship to the minor).
          </p>
          <p style={{ margin: '8px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Upon verified request, we will:
          </p>
          <ul style={{ margin: '4px 0 0 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Provide a summary of data associated with the teen&apos;s account.</li>
            <li>Delete the account and associated personal data (subject to legal retention requirements).</li>
            <li>Stop further collection/use of the teen&apos;s data.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>4. Safety &amp; Moderation for Minors</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>All content (photos, posts, comments) is subject to our <Link to="/community" style={linkStyle}>Community Guidelines</Link> — no harassment, explicit material, hate speech, or exploitation.</li>
            <li>In-app reporting tools allow users (including teens) to flag concerning content or behavior.</li>
            <li>Event directors moderate their own events and may set additional rules (e.g., restricting teen participation in certain divisions or judging).</li>
            <li>We may suspend or terminate accounts of minors who violate policies or if we receive credible reports of unsafe behavior.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>5. Contact for Parental Inquiries</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Parents or legal guardians with questions, concerns, or requests regarding a minor&apos;s account:
          </p>
          <p style={{ margin: '12px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            <strong>Email:</strong>{' '}
            <a href="mailto:support@crownhub.app?subject=Parental%20Consent%20/%20Minor%20Account%20Request" style={linkStyle}>support@crownhub.app</a>
          </p>
          <p style={{ margin: '8px 0 0 0', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>
            Subject Line: Parental Consent / Minor Account Request
          </p>
          <p style={{ margin: '12px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Please include:
          </p>
          <ul style={{ margin: '4px 0 0 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Your full name and relationship to the minor</li>
            <li>The minor&apos;s username or account email (if known)</li>
            <li>Nature of request (e.g., review activity, restrict features, delete account)</li>
            <li>Proof of guardianship if requesting data deletion or account closure</li>
          </ul>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            We will respond promptly and handle all requests confidentially and in compliance with applicable privacy laws (COPPA, CCPA/CPRA, GDPR where relevant).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>6. Additional Resources</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><Link to="/privacy" style={linkStyle}>Full Privacy Policy</Link> (including GDPR addendum)</li>
            <li><Link to="/coppa" style={linkStyle}>Children&apos;s Privacy Policy / COPPA Notice</Link></li>
            <li><Link to="/community" style={linkStyle}>Community Guidelines</Link></li>
            <li><Link to="/terms" style={linkStyle}>Terms of Service</Link></li>
            <li><Link to="/age-rating" style={linkStyle}>Age Rating &amp; Content Disclosure Statement</Link></li>
          </ul>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            We appreciate parents and guardians partnering with us to create a safe, positive pageant experience for teens. If you have suggestions to improve our minor protections, we welcome your feedback.
          </p>
        </div>

        <p style={{ margin: '24px 0 0 0', color: 'rgba(255,255,255,0.95)', fontStyle: 'italic' }}>
          Thank you for helping keep Crown Hub a respectful and empowering community for all ages.
        </p>

        <Link to="/legal" style={{ ...backLinkStyle, marginTop: 32 }}>← Back to Legal</Link>
      </div>
    </div>
  )
}
