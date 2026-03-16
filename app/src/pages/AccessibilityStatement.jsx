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

export default function AccessibilityStatement() {
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/legal" style={backLinkStyle}>← Back to Legal</Link>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Crown Hub Accessibility Statement
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          Last Updated: March 11, 2026
        </p>

        <p style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.95)' }}>
          Crown Hub is committed to making our mobile application inclusive and accessible to the widest possible audience, including people with disabilities. We strive to ensure that everyone in the pageant community—fans, contestants, judges, attendees, directors, and supporters—can fully participate in and enjoy the features of the App.
        </p>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
          This Accessibility Statement applies to the Crown Hub mobile application (iOS and Android versions).
        </p>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Our Commitment</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We aim to conform to the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA success criteria, as well as applicable sections of the Revised Section 508 Standards (U.S.) and relevant accessibility requirements in other jurisdictions (e.g., EN 301 549 in Europe). While mobile apps are not directly covered by WCAG in the same way as websites, we apply WCAG principles and mobile-specific best practices to achieve equivalent accessibility.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Current Accessibility Features</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            We have implemented or are working toward the following:
          </p>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li style={{ marginBottom: 8 }}>
              <strong>Screen Reader Support</strong>
              <ul style={{ margin: '4px 0 0 0', paddingLeft: 22 }}>
                <li>Compatible with VoiceOver (iOS) and TalkBack (Android) for navigation, reading text, announcing buttons, form fields, and dynamic content (e.g., judging scores, social feed posts, marketplace listings).</li>
                <li>Proper labeling of interactive elements (buttons, links, images) with meaningful accessible names.</li>
                <li>Logical focus order and keyboard navigation support where applicable.</li>
              </ul>
            </li>
            <li style={{ marginBottom: 8 }}>
              <strong>Text and Contrast</strong>
              <ul style={{ margin: '4px 0 0 0', paddingLeft: 22 }}>
                <li>Sufficient color contrast for text, icons, and UI elements (meeting or exceeding 4.5:1 for normal text and 3:1 for large text/graphics).</li>
                <li>Support for system-wide text size adjustments (Dynamic Type on iOS, font scaling on Android).</li>
                <li>High-contrast mode compatibility.</li>
              </ul>
            </li>
            <li style={{ marginBottom: 8 }}>
              <strong>Images and Media</strong>
              <ul style={{ margin: '4px 0 0 0', paddingLeft: 22 }}>
                <li>Meaningful alt text for images (e.g., contestant photos, marketplace product images).</li>
                <li>Captions or descriptions for key visual content where feasible.</li>
              </ul>
            </li>
            <li style={{ marginBottom: 8 }}>
              <strong>Forms and Inputs</strong>
              <ul style={{ margin: '4px 0 0 0', paddingLeft: 22 }}>
                <li>Clear labels and instructions for input fields (e.g., event creation forms, contestant sign-up, marketplace checkout).</li>
                <li>Error identification and suggestions announced to screen readers.</li>
              </ul>
            </li>
            <li>
              <strong>Navigation and Structure</strong>
              <ul style={{ margin: '4px 0 0 0', paddingLeft: 22 }}>
                <li>Consistent navigation patterns across screens.</li>
                <li>Logical heading structure and grouping of related content.</li>
              </ul>
            </li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Limitations &amp; Ongoing Improvements</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We recognize that full accessibility is an ongoing process. Current known limitations include:
          </p>
          <ul style={{ margin: '12px 0 0 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Some dynamic content (e.g., real-time score updates, live judging feeds) may not always announce changes perfectly to screen readers.</li>
            <li>Certain custom UI components (e.g., ticket scanner interface, complex scoring matrices) may require additional ARIA-like labeling or testing.</li>
            <li>Video content uploaded by users (e.g., talent performances) may lack captions unless provided by the uploader.</li>
          </ul>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            We are actively working on these areas through regular testing, user feedback, and updates. Our development team incorporates accessibility checks into our design and QA processes.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Feedback &amp; Reporting Issues</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We welcome your input to help us improve accessibility. If you encounter any barriers while using Crown Hub, please let us know:
          </p>
          <ul style={{ margin: '12px 0 0 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>
              <strong>Email:</strong>{' '}
              <a href="mailto:accessibility@crownhub.app" style={linkStyle}>accessibility@crownhub.app</a>
            </li>
            <li>
              <strong>In-App:</strong> Go to Legal → Accessibility Statement (this page), or Director menu → Contact Support. You can also email us directly using the link above.
            </li>
            <li><strong>Include:</strong> Description of the issue, device/OS version, screen reader used (e.g., VoiceOver, TalkBack), and steps to reproduce.</li>
          </ul>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            We aim to acknowledge accessibility feedback within 5 business days and address reported issues in upcoming releases where feasible.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Third-Party Content &amp; Services</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Some features rely on third-party services (e.g., Stripe checkout, Firebase analytics, external links). We select partners with strong accessibility commitments, but we cannot guarantee full accessibility of their embedded content. If you experience issues with third-party integrations, please report them so we can advocate or provide workarounds.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Contact for Accessibility Questions</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            For general accessibility inquiries:
          </p>
          <p style={{ margin: '12px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            <strong>Email:</strong>{' '}
            <a href="mailto:accessibility@crownhub.app" style={linkStyle}>accessibility@crownhub.app</a>
          </p>
          <p style={{ margin: '8px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Crown Hub<br />
            Cleveland, Alabama, USA
          </p>
        </div>

        <p style={{ margin: '24px 0 0 0', color: 'rgba(255,255,255,0.95)', fontStyle: 'italic' }}>
          Thank you for helping us build a more inclusive pageant platform. We value every member of our community and are dedicated to making Crown Hub accessible to all.
        </p>

        <Link to="/legal" style={{ ...backLinkStyle, marginTop: 32 }}>← Back to Legal</Link>
      </div>
    </div>
  )
}
