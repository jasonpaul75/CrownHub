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

export default function ChildrensPrivacyCOPPA() {
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/legal" style={backLinkStyle}>← Back to Legal</Link>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Crown Hub Children&apos;s Privacy Policy / COPPA Notice
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          Last Updated: March 11, 2026
        </p>

        <p style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.95)' }}>
          Crown Hub is committed to protecting the privacy and safety of children. This Children&apos;s Privacy Policy explains our practices regarding information collected from children under the age of 13 in the United States, in compliance with the Children&apos;s Online Privacy Protection Act (COPPA) and the Federal Trade Commission&apos;s COPPA Rule.
        </p>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>1. Our Policy on Children Under 13</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Crown Hub is not directed to children under 13, and we do not knowingly collect personal information from children under 13 without verifiable parental consent.
          </p>
          <ul style={{ margin: '12px 0 0 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>The App requires users to be at least 13 years old to create an account and use any features.</li>
            <li>During registration, users must affirm that they are 13 years of age or older.</li>
            <li>We do not offer any features, content, or promotions specifically targeted to children under 13.</li>
            <li>We do not allow accounts for users under 13, even with parental permission.</li>
          </ul>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Because the App is not intended for children under 13 and we take active steps to prevent collection of their personal information, we do not currently engage in COPPA-covered data collection practices.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>2. What Happens If We Learn of Information from a Child Under 13?</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            If we become aware that we have inadvertently collected personal information from a child under 13 without verifiable parental consent, we will:
          </p>
          <ul style={{ margin: '12px 0 0 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Delete the information from our systems as quickly as possible.</li>
            <li>Terminate or restrict the associated account.</li>
            <li>Not use the information for any purpose (except to the extent necessary to delete it).</li>
          </ul>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            If you believe your child under 13 has provided personal information to Crown Hub, please contact us immediately using the information below. We will promptly investigate and take appropriate action.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>3. Parental Rights &amp; How to Contact Us</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Parents or legal guardians who have questions about this policy, believe their child has accessed the App or provided information, or wish to review, delete, or stop further collection of any personal information we may have collected from their child, may contact us at:
          </p>
          <p style={{ margin: '12px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            <strong>Email:</strong>{' '}
            <a href="mailto:support@crownhub.app?subject=Children's%20Privacy%20/%20COPPA%20Inquiry" style={linkStyle}>support@crownhub.app</a>
          </p>
          <p style={{ margin: '8px 0 0 0', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>
            Subject Line: Children&apos;s Privacy / COPPA Inquiry
          </p>
          <p style={{ margin: '12px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Please include:
          </p>
          <ul style={{ margin: '4px 0 0 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Your full name and relationship to the child</li>
            <li>The child&apos;s username or any identifying information (if known)</li>
            <li>A description of your request (e.g., review, delete, or stop collection)</li>
          </ul>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            We will respond to verifiable parental requests within a reasonable time and in accordance with COPPA requirements.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>4. No Verifiable Parental Consent Process</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Because Crown Hub does not target or knowingly allow children under 13 to use the App, we do not maintain a process for obtaining verifiable parental consent at this time. If our practices change in the future and we begin to collect personal information from children under 13 with proper consent, we will update this notice and implement appropriate consent mechanisms consistent with COPPA.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>5. Integration with Main Privacy Policy</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            This Children&apos;s Privacy Policy supplements our main <Link to="/privacy" style={linkStyle}>Privacy Policy</Link>. For information about how we handle data from users 13 and older, please refer to the full Privacy Policy, which includes details on data collection, use, sharing, and your rights (including GDPR addendum for European users).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>6. Changes to This Notice</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We may update this Children&apos;s Privacy Policy from time to time. The updated date will appear at the top. We will notify users of material changes via in-app notice if required.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>7. Contact Information</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            For any questions or concerns related to children&apos;s privacy:
          </p>
          <p style={{ margin: '12px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            <strong>Email:</strong>{' '}
            <a href="mailto:support@crownhub.app" style={linkStyle}>support@crownhub.app</a>
          </p>
          <p style={{ margin: '8px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Crown Hub<br />
            Cleveland, Alabama, USA
          </p>
        </div>

        <p style={{ margin: '24px 0 0 0', color: 'rgba(255,255,255,0.95)', fontStyle: 'italic' }}>
          Thank you for helping us maintain a safe and appropriate platform for the pageant community. We take our responsibility to protect children&apos;s privacy very seriously.
        </p>

        <Link to="/legal" style={{ ...backLinkStyle, marginTop: 32 }}>← Back to Legal</Link>
      </div>
    </div>
  )
}
