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

export default function CommunityGuidelines() {
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/" style={backLinkStyle}>← Back to Crown Hub</Link>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Crown Hub Community Guidelines
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          Last Updated: March 11, 2026
        </p>

        <div style={sectionStyle}>
          <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
            At Crown Hub, we&apos;re building a positive, respectful, and inclusive space for everyone in the pageant community—fans, contestants, judges, attendees, directors, and supporters alike. These Community Guidelines outline what is (and isn&apos;t) allowed on the platform. They apply to all user-generated content, including photos, videos, captions, comments, social feed posts, contestant profiles, marketplace listings, event descriptions, and any other material you share or upload.
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            By using Crown Hub, you agree to follow these guidelines. Violations may result in content removal, account warnings, temporary restrictions, permanent bans, or legal action in serious cases.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>1. Be Respectful and Kind</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Treat everyone with dignity and respect—no matter their age, gender, race, ethnicity, religion, nationality, disability, sexual orientation, gender identity, appearance, pageant title, or background.</li>
            <li>Do not harass, bully, threaten, intimidate, stalk, dox (share personal information without consent), or engage in targeted abuse.</li>
            <li>Avoid derogatory, degrading, or demeaning language, including slurs, stereotypes, or hate speech.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>2. No Hate Speech or Discrimination</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Content that attacks, promotes hatred toward, or discriminates against individuals or groups based on protected characteristics is prohibited. This includes (but is not limited to) racism, sexism, homophobia, transphobia, religious intolerance, xenophobia, or body-shaming.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>3. Keep It Family-Friendly &amp; Appropriate for Pageants</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            Crown Hub is a family-oriented platform that celebrates talent, poise, and community. Do not post or share:
          </p>
          <ul style={{ margin: '0 0 12px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Nudity, pornography, or sexually explicit material</li>
            <li>Graphic violence, gore, or self-harm content</li>
            <li>Content glorifying illegal drug use, excessive alcohol consumption, or dangerous activities</li>
          </ul>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Swimwear, evening gown, and talent photos must align with standard pageant modesty standards (no explicit or overly revealing images).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>4. Be Truthful and Authentic</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Do not impersonate others, create fake accounts, or misrepresent your identity/role (especially as a director, judge, or contestant).</li>
            <li>Do not spread false information, rumors, or misleading claims about contestants, events, judges, or results.</li>
            <li>Marketplace listings must accurately describe items/services (gowns, coaching, headshots, etc.)—no bait-and-switch, counterfeit goods, or deceptive pricing.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>5. Respect Intellectual Property &amp; Rights</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Only upload content (photos, videos, music, designs) that you own or have full permission to share.</li>
            <li>Do not post copyrighted material without authorization (e.g., professional photos without photographer consent, music in talent videos without licensing).</li>
            <li>Respect trademarks—do not misuse pageant titles, logos, or brands in a way that causes confusion.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>6. No Illegal, Harmful, or Exploitative Content</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Do not promote, facilitate, or engage in illegal activities (fraud, scams, underage drinking/smoking promotion, human trafficking references, etc.).</li>
            <li>Do not exploit minors—content involving children must be appropriate, non-sexualized, and comply with all child protection laws.</li>
            <li>Do not solicit money outside the official marketplace/payment system.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>7. Fair Play in Judging &amp; Voting</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Do not attempt to manipulate scores, votes, or rankings through multiple accounts, bots, vote-buying, or coordinated efforts.</li>
            <li>Do not pressure, bribe, or threaten judges, contestants, or other users to influence outcomes.</li>
            <li>Directors must ensure judging processes are transparent and unbiased.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>8. Marketplace &amp; Transaction Rules</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Listings must be genuine pageant-related items/services.</li>
            <li>Do not post prohibited items (e.g., weapons, drugs, counterfeit goods, adult content).</li>
            <li>Communicate respectfully with buyers/sellers; resolve disputes privately or through support.</li>
            <li>Do not use the marketplace to conduct off-platform payments or share external payment info.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>9. Event-Specific Rules</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Follow any additional rules set by pageant directors for their events (e.g., dress code for photos, behavior expectations).</li>
            <li>Do not post spoilers, behind-the-scenes drama, or negative commentary that disrupts an ongoing event unless permitted by the director.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>10. Reporting &amp; Enforcement</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            If you see content that violates these guidelines, report it via the in-app &quot;Report&quot; button (available on posts, profiles, listings, etc.). We review reports promptly and take appropriate action based on severity.
          </p>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}>Repeated or severe violations may lead to:</p>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Content removal</li>
            <li>Temporary feature/account restrictions</li>
            <li>Permanent ban</li>
            <li>Referral to law enforcement if illegal activity is involved</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>11. Appeals</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            If your content or account is actioned and you believe it was a mistake, contact <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a> with details. We&apos;ll review appeals on a case-by-case basis.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Final Note</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            Crown Hub is about celebrating talent, building community, and creating positive pageant experiences. Let&apos;s keep the focus on empowerment, sportsmanship, and glamour—not drama or negativity.
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            If you have questions about these guidelines or need help reporting something, reach out to us at <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a>.
          </p>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Thank you for helping keep Crown Hub a sparkling, respectful place for everyone.
          </p>
        </div>

        <Link to="/" style={backLinkStyle}>← Back to Crown Hub</Link>
      </div>
    </div>
  )
}
