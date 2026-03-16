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

export default function EULA() {
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/" style={backLinkStyle}>← Back to Crown Hub</Link>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Crown Hub End-User License Agreement (EULA)
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          Last Updated: March 11, 2026
        </p>

        <div style={sectionStyle}>
          <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
            This End-User License Agreement (&quot;EULA&quot;) is a legal agreement between you (an individual or entity, referred to as &quot;you&quot; or &quot;Licensee&quot;) and Crown Hub (referred to as &quot;Licensor,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;), for the Crown Hub mobile application, including any associated software, updates, documentation, and online services (collectively, the &quot;Licensed Application&quot; or &quot;App&quot;).
          </p>
          <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
            By downloading, installing, accessing, or using the Licensed Application, you agree to be bound by the terms of this EULA. If you do not agree to these terms, you are not licensed to use the App and must immediately delete/uninstall it from all devices.
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            This EULA is in addition to (and does not replace) the Crown Hub Terms of Service and Privacy Policy, which also govern your use of the App. In the event of any conflict between this EULA and the Terms of Service, the Terms of Service shall control except where this EULA specifically addresses licensing rights.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>1. License Grant</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            Subject to your compliance with this EULA and the Terms of Service, Crown Hub grants you a limited, non-exclusive, non-transferable, non-sublicensable, revocable license to:
          </p>
          <ul style={{ margin: '0 0 12px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Download, install, and use one copy of the Licensed Application on mobile devices that you own or control, solely for your personal, non-commercial use (or, if you are a pageant director with valid paid access, for managing your authorized pageant events as permitted under the Terms of Service).</li>
            <li>Access and use any associated online services provided through the App (e.g., judging, social feed, marketplace, event management).</li>
          </ul>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            This license is for use on the number of devices permitted by the applicable app store (Apple App Store or Google Play Store) and your account type.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>2. License Restrictions</h2>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}>You may not:</p>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Copy, reproduce, distribute, modify, create derivative works of, publicly display, publicly perform, republish, download, store, license, sell, rent, lease, lend, transfer, or otherwise exploit the Licensed Application or any part thereof.</li>
            <li>Reverse engineer, decompile, disassemble, or attempt to derive the source code of the Licensed Application (except to the extent that such restriction is expressly prohibited by applicable law).</li>
            <li>Remove, obscure, or alter any copyright, trademark, or other proprietary notices.</li>
            <li>Use the App in any manner that could disable, overburden, damage, or impair the service or interfere with any other party&apos;s use.</li>
            <li>Use any robot, spider, crawler, scraper, or other automated means to access the App or extract data.</li>
            <li>Circumvent, disable, or otherwise interfere with security-related features of the App or features that prevent or restrict use or copying of any content.</li>
            <li>Use the App for any commercial purpose except as expressly authorized for paid director accounts managing legitimate pageant events.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>3. Ownership</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            The Licensed Application (including all code, graphics, interfaces, trademarks, logos, sounds, music, artwork, and other content) is owned by Crown Hub or its licensors and is protected by United States and international copyright, trademark, patent, trade secret, and other intellectual property laws. This EULA grants you no title or ownership in the Licensed Application—only the limited license described above.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>4. Updates and Maintenance</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>We may, but are not obligated to, provide updates, enhancements, or modifications to the Licensed Application (&quot;Updates&quot;). Updates may include bug fixes, new features, or changes that remove or modify existing features.</li>
            <li>You agree that Updates may be automatically installed without additional notice or consent. You may be required to install Updates to continue using certain features or the App as a whole.</li>
            <li>We are not obligated to provide any maintenance, support, or Updates.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>5. Third-Party Services and Content</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            The Licensed Application may integrate or link to third-party services (e.g., Stripe for payments, cloud storage, analytics providers, social media logins). Your use of those services is governed by their separate terms and policies—not this EULA. We are not responsible for the availability, accuracy, or content of third-party services or materials accessed through the App.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>6. Termination</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            This license terminates automatically if you fail to comply with any term of this EULA or the Terms of Service. Upon termination (for any reason): You must immediately cease all use of the Licensed Application; delete or uninstall the App from all devices in your possession or control; all rights granted to you under this EULA cease.
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Sections concerning ownership, disclaimers, limitation of liability, indemnification, governing law, and any other provisions that by their nature should survive termination will survive.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>7. Disclaimers</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            THE LICENSED APPLICATION IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE, NON-INFRINGEMENT, OR THAT THE APP WILL BE ERROR-FREE, SECURE, OR UNINTERRUPTED. WE DO NOT WARRANT THAT ANY DEFECTS WILL BE CORRECTED OR THAT THE APP WILL MEET YOUR REQUIREMENTS.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>8. Limitation of Liability</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            TO THE MAXIMUM EXTENT PERMITTED BY LAW, CROWN HUB SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING FROM OR RELATED TO THIS EULA OR THE USE OF THE LICENSED APPLICATION, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGES. OUR TOTAL AGGREGATE LIABILITY SHALL NOT EXCEED THE AMOUNT YOU PAID FOR THE LICENSED APPLICATION OR RELATED SERVICES IN THE TWELVE (12) MONTHS PRECEDING THE CLAIM (OR $50.00 USD IF NO PAYMENT WAS MADE).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>9. Indemnification</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            You agree to indemnify, defend, and hold harmless Crown Hub, its affiliates, officers, directors, employees, agents, and licensors from any claims, liabilities, damages, losses, and expenses (including reasonable attorneys&apos; fees) arising from your use of the Licensed Application, violation of this EULA, or infringement of third-party rights.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>10. Governing Law &amp; Dispute Resolution</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            This EULA is governed by the laws of the State of Georgia, United States, without regard to conflict of law principles. Any dispute arising out of or relating to this EULA shall be resolved exclusively in the state or federal courts located in Fulton County, Georgia. You consent to the personal jurisdiction and venue of those courts.
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            For users in the European Union/EEA/UK: Mandatory consumer rights under local law are not affected. You may also have the right to bring proceedings in your country of residence.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>11. Miscellaneous</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Entire Agreement:</strong> This EULA, together with the Terms of Service and Privacy Policy, constitutes the entire agreement between you and Crown Hub regarding the Licensed Application.</li>
            <li><strong>Severability:</strong> If any provision is held invalid or unenforceable, the remaining provisions remain in full force.</li>
            <li><strong>No Waiver:</strong> Failure to enforce any right does not constitute a waiver.</li>
            <li><strong>Assignment:</strong> We may assign this EULA without your consent; you may not assign it without our prior written consent.</li>
            <li><strong>Export Compliance:</strong> You agree to comply with all applicable export control laws.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>12. Contact Us</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Questions about this EULA:<br />
            Email: <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a><br />
            Crown Hub<br />
            Cleveland, Alabama, USA
          </p>
          <p style={{ margin: '20px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            By using the Crown Hub App, you acknowledge that you have read, understood, and agree to be bound by this EULA. Thank you for choosing Crown Hub—let&apos;s crown the future together!
          </p>
        </div>

        <Link to="/legal" style={backLinkStyle}>← Back to Legal</Link>
      </div>
    </div>
  )
}
