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

export default function BetaTestingDisclaimer() {
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/legal" style={backLinkStyle}>← Back to Legal</Link>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Crown Hub Beta / TestFlight / Early Access Disclaimer
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          Last Updated: March 11, 2026
        </p>

        <p style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.95)' }}>
          Crown Hub may offer pre-release, beta, TestFlight (iOS), early access, or preview versions of the App (&quot;Beta Version&quot;) to selected users for testing and feedback purposes. By participating in any Beta Version program, you agree to the following terms.
        </p>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>1. Nature of Beta Versions</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Beta Versions are pre-release software and are provided as-is and as-available.</li>
            <li>They are not the final product and may contain bugs, errors, incomplete features, performance issues, data loss risks, crashes, security vulnerabilities, or other defects.</li>
            <li>Features, user interface, functionality, and performance may change significantly (or be removed entirely) between Beta Versions and the final public release.</li>
            <li>Data entered or content uploaded during Beta testing (e.g., event setups, photos, scores, marketplace listings) may be lost, deleted, or become inaccessible when the Beta ends or the App is updated to the production version.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>2. No Warranties or Guarantees</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)', fontWeight: 600 }}>
            THE BETA VERSION IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; WITHOUT ANY WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE, NON-INFRINGEMENT, OR THAT THE SOFTWARE WILL BE ERROR-FREE, SECURE, UNINTERRUPTED, OR COMPATIBLE WITH ALL DEVICES.
          </p>
          <p style={{ margin: '12px 0 0 0', color: 'rgba(255,255,255,0.95)', fontWeight: 600 }}>
            CROWN HUB SPECIFICALLY DISCLAIMS ANY LIABILITY FOR:
          </p>
          <ul style={{ margin: '8px 0 0 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Data loss or corruption</li>
            <li>Inaccurate judging/scoring results</li>
            <li>Failed payments or subscription issues</li>
            <li>Loss of access to events, profiles, or marketplace items</li>
            <li>Any direct, indirect, incidental, special, consequential, or punitive damages arising from use of the Beta Version</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>3. Feedback &amp; Reporting</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We greatly value your feedback during Beta testing. By submitting bug reports, suggestions, feature requests, or other input (via in-app tools, email, or designated channels), you grant Crown Hub an irrevocable, royalty-free, worldwide license to use, modify, and incorporate your feedback into the App or related products without compensation or attribution.
          </p>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            You agree not to disclose, share, or publish any non-public information about the Beta Version (e.g., unreleased features, screenshots of new screens, internal event tools) without our express written permission. Breaches may result in removal from the Beta program and/or legal action.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>4. Participation &amp; Termination</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Participation in the Beta program is voluntary and at Crown Hub&apos;s sole discretion.</li>
            <li>We may remove you from the Beta program, revoke access, or end the Beta phase at any time without notice or liability.</li>
            <li>Upon termination of the Beta or your removal, you must stop using the Beta Version and delete it from all devices.</li>
            <li>Your access to the production version of the App is not guaranteed and may require a separate account or subscription.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>5. Data &amp; Privacy</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Any personal information or user-generated content you provide during Beta testing is subject to our <Link to="/privacy" style={linkStyle}>Privacy Policy</Link> (including the GDPR addendum where applicable).
          </p>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            We may collect additional diagnostic, crash, and usage data to improve the App. See the Privacy Policy for details.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>6. Compliance with App Store Rules</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>If participating via Apple TestFlight, you are also bound by Apple&apos;s TestFlight Terms and Conditions.</li>
            <li>If participating via Google Play Internal Testing or other channels, you are bound by the respective platform&apos;s beta testing terms.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>7. Contact</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Questions or issues during Beta testing:
          </p>
          <p style={{ margin: '12px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            <strong>Email:</strong>{' '}
            <a href="mailto:support@crownhub.app?subject=Beta%20/%20TestFlight%20Feedback%20or%20Issue" style={linkStyle}>support@crownhub.app</a>
          </p>
          <p style={{ margin: '8px 0 0 0', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>
            Subject: Beta / TestFlight Feedback or Issue
          </p>
        </div>

        <p style={{ margin: '24px 0 0 0', color: 'rgba(255,255,255,0.95)', fontStyle: 'italic' }}>
          By installing, accessing, or using any Beta Version of Crown Hub, you acknowledge that you have read, understood, and agree to this Disclaimer. Thank you for helping us test and improve the App—we truly appreciate your time and input as we build the ultimate pageant community platform!
        </p>

        <Link to="/legal" style={{ ...backLinkStyle, marginTop: 32 }}>← Back to Legal</Link>
      </div>
    </div>
  )
}
