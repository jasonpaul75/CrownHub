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
const tableWrap = { overflowX: 'auto', marginBottom: 16 }
const tableStyle = { width: '100%', borderCollapse: 'collapse', fontSize: 14 }
const thStyle = { textAlign: 'left', padding: '10px 12px', borderBottom: `1px solid ${gold}`, color: gold }
const tdStyle = { padding: '10px 12px', borderBottom: '1px solid rgba(255,255,255,0.2)', color: 'rgba(255,255,255,0.95)' }

export default function CookiePolicy() {
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/legal" style={backLinkStyle}>← Back to Legal</Link>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Crown Hub Cookie Policy
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          Last Updated: March 11, 2026
        </p>

        <div style={sectionStyle}>
          <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
            Crown Hub (&quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) uses cookies, web beacons, pixels, local storage, mobile device identifiers, and similar tracking technologies (collectively referred to as &quot;cookies and similar technologies&quot; or &quot;tracking technologies&quot;) in our mobile application (&quot;App&quot;) and any associated websites or web-based features (collectively, the &quot;Service&quot;).
          </p>
          <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
            This Cookie Policy explains what these technologies are, how and why we use them, the types we employ, and your choices regarding them. It supplements our Privacy Policy and applies primarily to users accessing any web-based portions of the Service (e.g., login flows, linked web pages, or webviews within the App). Purely native mobile functionality may rely on device storage or app-specific identifiers rather than traditional browser cookies.
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            By using the Service, you consent to our use of cookies and similar technologies as described in this Policy (where consent is required under applicable law).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>1. What Are Cookies and Similar Technologies?</h2>
          <ul style={{ margin: '0 0 12px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Cookies:</strong> Small text files placed on your device (mobile or computer) by the Service or third parties. They help the Service recognize your device, remember preferences, and collect usage information.</li>
            <li><strong>Similar Technologies:</strong> Include pixels/tags (small code snippets that track actions), SDKs (software development kits embedded in the App), device identifiers (e.g., advertising ID, IDFA/GAID), local storage, and session storage.</li>
          </ul>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            These technologies may be first-party (set by Crown Hub) or third-party (set by partners like analytics providers, payment processors, or advertising networks).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>2. Why We Use Cookies and Similar Technologies</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>We use them for the following purposes:</p>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}><strong>Essential / Strictly Necessary</strong></p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Enable core functionality (e.g., logging in, maintaining your session, navigating between screens, saving preferences like dark mode or language).</li>
            <li>Authenticate users and prevent fraudulent use.</li>
            <li>Ensure security (e.g., detecting unusual login attempts).</li>
          </ul>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>These are always active and do not require consent.</p>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}><strong>Performance &amp; Analytics</strong></p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Understand how users interact with the App (e.g., which features are used most, time spent on judging or social feed, crash reports).</li>
            <li>Measure and improve performance, fix bugs, and optimize user experience.</li>
            <li>Provide aggregated, anonymized insights (e.g., number of active events, popular marketplace categories).</li>
          </ul>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}><strong>Functional / Preference</strong></p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Remember choices (e.g., selected event filters, notification settings, saved drafts for posts).</li>
            <li>Enable personalized features (e.g., showing relevant pageant events based on past activity).</li>
          </ul>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}><strong>Marketing / Advertising (limited use)</strong></p>
          <ul style={{ margin: '0 0 12px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Deliver more relevant content or promotions (e.g., in-app banners for upcoming events or marketplace items).</li>
            <li>Measure effectiveness of our own promotional campaigns.</li>
          </ul>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We do not currently serve third-party behavioral advertising (e.g., retargeting ads across other apps/websites) and do not sell your personal information for cross-context behavioral advertising.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>3. Types of Cookies &amp; Similar Technologies We Use</h2>
          <div style={tableWrap}>
            <table style={tableStyle}>
              <thead>
                <tr>
                  <th style={thStyle}>Category</th>
                  <th style={thStyle}>Examples of Providers/Tools</th>
                  <th style={thStyle}>Purpose</th>
                  <th style={thStyle}>Duration / Persistence</th>
                  <th style={thStyle}>Consent Required?</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={tdStyle}>Essential</td>
                  <td style={tdStyle}>Crown Hub (first-party), Firebase Auth</td>
                  <td style={tdStyle}>Login sessions, security tokens, basic navigation</td>
                  <td style={tdStyle}>Session or persistent (until logout/delete)</td>
                  <td style={tdStyle}>No</td>
                </tr>
                <tr>
                  <td style={tdStyle}>Analytics</td>
                  <td style={tdStyle}>Firebase Analytics, Google Analytics for Firebase</td>
                  <td style={tdStyle}>Usage patterns, crashes, feature adoption</td>
                  <td style={tdStyle}>Up to 26 months (configurable)</td>
                  <td style={tdStyle}>Yes (non-essential)</td>
                </tr>
                <tr>
                  <td style={tdStyle}>Functional</td>
                  <td style={tdStyle}>Crown Hub local storage, device preferences</td>
                  <td style={tdStyle}>Remember user settings (e.g., event favorites, notification opt-ins)</td>
                  <td style={tdStyle}>Persistent (until cleared)</td>
                  <td style={tdStyle}>Yes (non-essential)</td>
                </tr>
                <tr>
                  <td style={tdStyle}>Marketing (limited)</td>
                  <td style={tdStyle}>In-app messaging or push notification SDKs</td>
                  <td style={tdStyle}>Measure engagement with in-app promotions</td>
                  <td style={tdStyle}>Varies</td>
                  <td style={tdStyle}>Yes</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We do not use third-party advertising cookies or trackers for personalized ads across apps/websites.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>4. How to Manage Cookies &amp; Tracking Technologies</h2>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}><strong>In the App</strong></p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>On first launch (especially for EU/UK/EEA users), you will see a consent banner allowing you to accept or reject non-essential cookies/tracking.</li>
            <li>Go to Settings &gt; Privacy &amp; Data &gt; Manage Tracking &amp; Cookies to:
              <ul style={{ marginTop: 8, paddingLeft: 22 }}>
                <li>Review current consents</li>
                <li>Withdraw consent for analytics, functional, or marketing tracking</li>
                <li>Opt out of personalized in-app recommendations (where applicable)</li>
              </ul>
            </li>
          </ul>
          <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
            Disabling non-essential tracking may limit some features (e.g., personalized event suggestions, detailed analytics-based improvements).
          </p>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}><strong>Device-Level Controls</strong></p>
          <ul style={{ margin: '0 0 12px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>iOS:</strong> Settings &gt; Privacy &gt; Tracking → Turn off &quot;Allow Apps to Request to Track&quot; or manage app-specific permissions.</li>
            <li><strong>Android:</strong> Settings &gt; Google &gt; Ads → Opt out of Ads Personalization; or restrict app permissions.</li>
            <li>Clear app data/cache or reinstall the App to reset local storage (this will log you out and reset preferences).</li>
          </ul>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Note: Blocking essential technologies may prevent the App from functioning properly (e.g., inability to log in or maintain session).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>5. Third-Party Technologies</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>We partner with:</p>
          <ul style={{ margin: '0 0 12px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Stripe</strong> (payment processing) – Uses session cookies for secure checkout flows.</li>
            <li><strong>Firebase</strong> (Google) – Analytics, crash reporting, authentication – subject to Google&apos;s privacy terms.</li>
            <li>Any other SDKs or webviews used in the App follow their own policies (linked where applicable).</li>
          </ul>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We do not control third-party technologies and are not responsible for their privacy practices. Review their policies directly.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>6. International Users &amp; Legal Basis</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>For users in the EU/EEA/UK</strong> (under GDPR/UK GDPR/ePrivacy Directive): We rely on consent for non-essential cookies and similar technologies. Consent is freely given, specific, informed, and easy to withdraw.</li>
            <li><strong>For California residents</strong> (CCPA/CPRA): We disclose categories of personal information collected via cookies and provide opt-out options for &quot;sales&quot; or &quot;sharing&quot; (we do not sell personal information).</li>
            <li>We use reasonable measures to honor global privacy signals (e.g., Global Privacy Control where technically feasible).</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>7. Changes to This Cookie Policy</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We may update this Policy to reflect changes in technology, features, or legal requirements. The updated date will be posted here. Significant changes will be notified in-App or via email.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>8. Contact Us</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Questions about cookies, tracking, or your choices:<br />
            Email: <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a><br />
            Subject: Cookie Policy Inquiry
          </p>
          <p style={{ margin: '20px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Thank you for using Crown Hub. We strive to balance great functionality with strong privacy protections.
          </p>
        </div>

        <Link to="/legal" style={backLinkStyle}>← Back to Legal</Link>
      </div>
    </div>
  )
}
