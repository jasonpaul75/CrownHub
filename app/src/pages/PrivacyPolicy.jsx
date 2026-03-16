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

export default function PrivacyPolicy() {
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/" style={backLinkStyle}>← Back to Crown Hub</Link>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Crown Hub Privacy Policy
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          Last Updated: March 11, 2026
        </p>

        <div style={sectionStyle}>
          <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
            Crown Hub (&quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) operates the Crown Hub mobile application (the &quot;App&quot;), a platform that enables users to judge pageant contestants, engage in social features, upload and share photos, access a pageant marketplace, explore a pageant database, and allows pageant directors to manage events, including purchasing usage rights on a subscription or per-event basis.
          </p>
          <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
            We are committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use the App. By downloading, installing, or using the App, you agree to the practices described in this Policy. If you do not agree, please do not use the App.
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            This Policy complies with applicable U.S. laws, including the California Consumer Privacy Act (CCPA) as amended by the California Privacy Rights Act (CPRA), and takes into account principles from other privacy frameworks like GDPR where relevant for international users.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>1. Information We Collect</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            We collect information in the following categories:
          </p>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Information You Provide Directly</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Account information:</strong> Name, email address, phone number (optional), username, password, profile photo, and account type (fan/attendee/contestant/viewer or director).</li>
            <li><strong>Event-related data:</strong> When acting as a director, event details (name, date, location, schedule), contestant information (names, photos, divisions), judge assignments, scoring criteria, areas of competition.</li>
            <li><strong>User-generated content:</strong> Photos and videos uploaded by contestants or users, posts/comments in the social feed, judgments/scores/votes cast.</li>
            <li><strong>Payment information:</strong> For directors subscribing monthly or paying per-event, or users purchasing marketplace items/entry fees — we do not store full payment card details; these are processed securely by our third-party payment processor (Stripe).</li>
            <li><strong>Communications:</strong> Messages, support requests, or feedback submitted through the App.</li>
          </ul>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Information Collected Automatically</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Device and usage data:</strong> Device type/model, operating system, unique device identifiers, IP address, mobile carrier, app version, crash logs, and diagnostic data.</li>
            <li><strong>Usage analytics:</strong> How you interact with the App (features used, time spent, pages viewed, judgments cast, social interactions).</li>
            <li><strong>Location data:</strong> Approximate location (city/state) derived from IP address or device settings (only if you enable location services for event discovery or check-ins; precise location is not collected without consent).</li>
          </ul>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Information from Third Parties</p>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>If you sign in via social media or other services, we may receive basic profile information (e.g., name, email, profile picture) from those providers.</li>
            <li><strong>Payment processor (Stripe):</strong> Transaction confirmations and limited payment metadata (no full card numbers).</li>
            <li><strong>Marketplace or event interactions:</strong> Data from contestants signing up or users purchasing items/services.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>2. How We Use Your Information</h2>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}>
            We use your information to:
          </p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Provide and improve the App&apos;s core features (judging, voting, social feed, photo uploads, marketplace, event management).</li>
            <li>Authenticate accounts and enable secure access.</li>
            <li>Process payments and subscriptions (via Stripe).</li>
            <li>Facilitate real-time judging, scoring, and results calculation for events.</li>
            <li>Moderate content in the social feed and ensure community guidelines are followed.</li>
            <li>Send notifications (event updates, scores, marketplace purchases, reminders).</li>
            <li>Analyze usage to enhance performance, fix bugs, and develop new features.</li>
            <li>Prevent fraud, abuse, or violations of our Terms.</li>
            <li>Comply with legal obligations, respond to requests from authorities, or protect our rights.</li>
          </ul>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We do not use your personal information for automated decision-making that produces legal effects concerning you.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>3. Sharing and Disclosure of Information</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            We do not sell your personal information. We may share it in these limited circumstances:
          </p>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>With pageant directors:</strong> For events you participate in (as contestant/judge/attendee), your relevant data (e.g., scores, photos, profile) may be visible to the director and judges.</li>
            <li><strong>With service providers:</strong> Third parties that help us operate the App (hosting, analytics, payment processing — e.g., Stripe, cloud storage providers). These providers are contractually obligated to protect your data.</li>
            <li><strong>For marketplace transactions:</strong> Relevant details shared with sellers/service providers to fulfill purchases.</li>
            <li><strong>In business transfers:</strong> If we merge, acquire, or sell assets, your information may transfer to the new entity.</li>
            <li><strong>For legal reasons:</strong> To comply with laws, respond to subpoenas, protect safety, or enforce our rights.</li>
            <li><strong>With your consent:</strong> For any other purpose you explicitly approve.</li>
          </ul>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Aggregated/anonymized data (non-personal) may be shared for analytics or research.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>4. Data Storage and Security</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We store your data on secure servers in the United States (and may use cloud providers with global data centers). We implement reasonable technical and organizational measures (encryption in transit/rest, access controls) to protect against unauthorized access, loss, or misuse. However, no system is 100% secure — we cannot guarantee absolute security.
          </p>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            <strong>Data retention:</strong> We keep your information as long as your account is active, plus a reasonable period afterward for legal/compliance needs. Event data may be retained longer for historical/record purposes unless you request deletion (subject to legal holds). After events end, directors may choose to finish/delete event data.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>5. Your Privacy Rights</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            Depending on your location (e.g., California residents under CCPA/CPRA):
          </p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Right to know:</strong> Request categories/types of personal information collected, sources, purposes, and categories shared.</li>
            <li><strong>Right to access:</strong> Request specific pieces of your data.</li>
            <li><strong>Right to delete:</strong> Request deletion of your personal information (subject to exceptions, e.g., legal obligations).</li>
            <li><strong>Right to correct:</strong> Request correction of inaccurate data.</li>
            <li><strong>Right to opt-out of sale/sharing:</strong> We do not sell or share personal information for cross-context behavioral advertising.</li>
            <li><strong>Right to limit use of sensitive information:</strong> We do not collect or use sensitive personal information beyond what&apos;s necessary.</li>
            <li><strong>Right to non-discrimination:</strong> We will not discriminate against you for exercising rights.</li>
          </ul>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            To exercise rights, contact us at <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a> (or in-app support). We may verify your identity before responding. Authorized agents may submit requests with proof of authorization.
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            You may also: Update/delete profile data in App settings; opt-out of notifications/marketing; delete your account (permanently removes most personal data; some logs retained for compliance).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>6. Children&apos;s Privacy</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            The App is not intended for children under 13 (or 16 in some jurisdictions). We do not knowingly collect personal information from children. If we learn we have, we will delete it promptly. Contact us if you believe a child provided data. See our{' '}
            <Link to="/coppa" style={{ color: gold, textDecoration: 'underline' }}>Children&apos;s Privacy Policy / COPPA Notice</Link> for full details.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>7. International Users</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            The App is hosted in the U.S. If you access from outside the U.S., your information transfers to and processes in the U.S. (and possibly other countries). By using the App, you consent to this transfer.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>8. Third-Party Links and Services</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            The App may link to third-party sites/services (e.g., Stripe). We are not responsible for their privacy practices — review their policies.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>9. Changes to This Policy</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We may update this Policy. Changes will be posted here with an updated &quot;Last Updated&quot; date. Significant changes may include in-app notice or email. Continued use after changes constitutes acceptance.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>10. Contact Us</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            For questions, rights requests, or concerns:<br />
            Email: <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a><br />
            Address: Crown Hub, Cleveland, Alabama, USA
          </p>
          <p style={{ margin: '20px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Thank you for trusting Crown Hub with your pageant experience. We value your privacy and strive to handle your information responsibly. 👑
          </p>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid rgba(255,255,255,0.2)', margin: '32px 0' }} />

        <h1 style={{ margin: '0 0 8px 0', fontSize: 24, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Crown Hub GDPR Compliance Addendum / EU Privacy Notice
        </h1>
        <p style={{ margin: '0 0 24px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          Last Updated: March 11, 2026
        </p>

        <div style={sectionStyle}>
          <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
            Crown Hub is primarily offered from the United States and our main Privacy Policy addresses U.S. privacy laws such as CCPA/CPRA. However, if you are located in the European Union (EU), European Economic Area (EEA), United Kingdom (UK), or Switzerland (collectively &quot;Europe&quot;), or if Crown Hub processes your personal data while you are in Europe, the General Data Protection Regulation (GDPR) (EU) 2016/679, UK GDPR, and related laws apply to that processing.
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            This Addendum supplements our main Privacy Policy and explains additional GDPR-specific rights, obligations, and practices. It takes precedence over any conflicting terms in the main Privacy Policy for European users/data subjects.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>1. Who is the Data Controller?</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            Crown Hub (operated by Pageant Expressions), based in Cleveland, Alabama, USA, acts as the data controller for personal data processed through the App, unless otherwise specified (e.g., pageant directors may act as separate controllers for event-specific data they upload/manage).
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            If you have questions or wish to exercise rights, contact our Data Protection contact:<br />
            Email: <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a> (Attn: GDPR Requests)<br />
            We will respond within one month (extendable under GDPR Art. 12).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>2. Lawful Bases for Processing (GDPR Art. 6)</h2>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}>We rely on the following lawful bases:</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Contract</strong> — To provide core App features (e.g., creating accounts, judging, event management, marketplace transactions).</li>
            <li><strong>Consent</strong> — For optional processing like marketing emails/notifications, certain photo uploads/sharing in social feed, precise location (if enabled), or non-essential analytics. Consent is granular, freely given, and easy to withdraw (same effort as giving).</li>
            <li><strong>Legitimate Interests</strong> — For essential operations like fraud prevention, security, app improvements, debugging, and aggregated analytics (balanced against your rights via LIA where required).</li>
            <li><strong>Legal Obligation</strong> — To comply with laws (e.g., tax/payment records via Stripe).</li>
            <li><strong>Vital Interests / Public Interest</strong> — Rarely applicable, but possible in safety/emergency scenarios at events.</li>
          </ul>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            For special categories (e.g., photos revealing ethnicity/religion if visible in pageant context), we rely on explicit consent or manifestly made public by you (GDPR Art. 9).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>3. International Data Transfers (GDPR Chapter V)</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            Data is primarily processed in the United States (and cloud providers with global locations). Transfers outside Europe use:
          </p>
          <ul style={{ margin: '0 0 12px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>EU-U.S. Data Privacy Framework (if certified; check our status).</li>
            <li>Standard Contractual Clauses (SCCs) with processors.</li>
            <li>Adequacy decisions where available.</li>
          </ul>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We conduct Transfer Impact Assessments and ensure supplementary measures protect data.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>4. Your GDPR Rights (Art. 15–22)</h2>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}>You have the right to:</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Access your data (Art. 15)</strong> — Request a copy.</li>
            <li><strong>Rectification (Art. 16)</strong> — Correct inaccurate data.</li>
            <li><strong>Erasure (&quot;right to be forgotten&quot;) (Art. 17)</strong> — Delete data (subject to exceptions like legal retention).</li>
            <li><strong>Restriction of processing (Art. 18).</strong></li>
            <li><strong>Data Portability (Art. 20)</strong> — Receive data in structured format.</li>
            <li><strong>Object to processing</strong> based on legitimate interests or direct marketing (Art. 21).</li>
            <li><strong>Withdraw consent</strong> at any time (without affecting prior lawfulness).</li>
            <li><strong>Not be subject to solely automated decisions</strong> with legal effects (Art. 22) — we do not currently engage in this.</li>
          </ul>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            To exercise rights: Email <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a> with proof of identity. We verify and respond free of charge (unless manifestly unfounded/excessive).
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            You also have the right to lodge a complaint with your local supervisory authority (e.g., in your EU member state or ICO in UK).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>5. Consent Management for App Features</h2>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>On first launch (for EU users):</strong> We display a clear, granular consent banner for non-essential processing (analytics, marketing, certain social/sharing features).</li>
            <li>Consent is separate for each purpose (e.g., push notifications vs. social feed visibility).</li>
            <li><strong>Withdrawal:</strong> Via App settings &gt; Privacy &gt; Manage Consent (easy toggle; no darker pattern).</li>
            <li><strong>User-generated content (photos, posts, scores):</strong> Uploading makes data &quot;manifestly public&quot; in event context, but you control visibility/sharing settings where possible. Directors may process as separate controllers — contact them directly for event-specific erasure.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>6. Data Protection by Design &amp; Default (Art. 25)</h2>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}>We implement:</p>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Data minimization (collect only what&apos;s needed).</li>
            <li>Pseudonymization where feasible.</li>
            <li>Security (encryption, access controls).</li>
            <li>DPIAs for high-risk processing (e.g., large-scale scoring/social features).</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>7. Children&apos;s Data</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We do not target or knowingly collect data from children under 16 (or lower age per member state). Parental consent required under 16 for information society services.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>8. Changes &amp; Contact</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Updates posted here with date. Significant changes notified in-App or via email. For full policy or questions: <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a>.
          </p>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            By using Crown Hub from Europe, you acknowledge this GDPR Addendum applies. Thank you for helping us maintain a transparent, privacy-respecting pageant community!
          </p>
        </div>

        <Link to="/" style={backLinkStyle}>← Back to Crown Hub</Link>
      </div>
    </div>
  )
}
