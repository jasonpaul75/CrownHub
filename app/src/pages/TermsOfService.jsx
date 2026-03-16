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

export default function TermsOfService() {
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/" style={backLinkStyle}>← Back to Crown Hub</Link>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Crown Hub Terms of Service
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          Last Updated: March 11, 2026
        </p>

        <div style={sectionStyle}>
          <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
            Welcome to Crown Hub (the &quot;App&quot;), a mobile application that connects pageant fans, contestants, attendees, judges, and directors. These Terms of Service (&quot;Terms&quot;) govern your access to and use of the Crown Hub mobile application and any related services (collectively, the &quot;Service&quot;).
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            By downloading, installing, registering for, accessing, or using the Service, you agree to be bound by these Terms. If you do not agree, you may not use the Service.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>1. Eligibility</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            You must be at least 13 years old (or the minimum age required in your country to use online services without parental consent) to use the Service. If you are under 16 (or the applicable digital consent age in your jurisdiction), you must have verifiable parental or guardian consent to create an account and use features that involve sharing personal data or user-generated content.
          </p>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Directors and organizers using paid features (monthly subscription or pay-per-event) represent that they are authorized to act on behalf of the pageant/event they manage.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>2. Accounts</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>You are responsible for maintaining the confidentiality of your login credentials and for all activities under your account.</li>
            <li>You agree to provide accurate, current, and complete information during registration and to update it as needed.</li>
            <li>We reserve the right to suspend or terminate accounts for violations of these Terms, fraudulent activity, or at our sole discretion.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>3. User Roles and Responsibilities</h2>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Fans, Attendees, Contestants, Viewers (Free Accounts)</p>
          <p style={{ margin: '0 0 4px 0', color: 'rgba(255,255,255,0.95)' }}>You may:</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Judge contestants and cast votes/scores during authorized events</li>
            <li>Upload photos (subject to event rules and content guidelines)</li>
            <li>Participate in the social feed</li>
            <li>Browse and purchase items/services in the Pageant Marketplace</li>
            <li>Access the pageant database</li>
          </ul>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Pageant Directors/Organizers (Paid Access)</p>
          <p style={{ margin: '0 0 4px 0', color: 'rgba(255,255,255,0.95)' }}>You may:</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Create and manage events</li>
            <li>Add contestants, judges, divisions, areas of competition</li>
            <li>Enable judging, photo uploads, social feed, and marketplace features</li>
            <li>Set entry fees, sell tickets/merchandise/services</li>
            <li>Access scoring, results, and order data</li>
          </ul>
          <p style={{ margin: '0 0 4px 0', color: 'rgba(255,255,255,0.95)' }}>Directors are responsible for:</p>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Ensuring all contestants, judges, and attendees are appropriately informed about data collection and usage</li>
            <li>Complying with applicable laws (including child protection, payment processing, tax obligations)</li>
            <li>Obtaining necessary consents for processing personal data of participants (especially minors)</li>
            <li>Moderating event-specific content and handling disputes related to their events</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>4. User-Generated Content</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            You retain ownership of content you upload (photos, posts, comments, contestant profiles, etc.), but you grant Crown Hub a worldwide, non-exclusive, royalty-free, sublicensable, transferable license to host, display, reproduce, distribute, modify (for formatting/technical purposes), and use the content in connection with operating, promoting, and improving the Service.
          </p>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}>You represent and warrant that:</p>
          <ul style={{ margin: '0 0 12px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>You own or have all necessary rights to the content</li>
            <li>The content does not infringe third-party rights</li>
            <li>The content complies with our Community Guidelines (no harassment, hate speech, explicit/illegal material, etc.)</li>
          </ul>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We may remove or restrict access to content that violates these Terms or our policies at any time.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>5. Payments and Subscriptions</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Director access requires either a monthly subscription or pay-per-event fee.</li>
            <li>All payments are processed securely by Stripe. We do not store full payment card details.</li>
            <li>Subscriptions auto-renew unless canceled before the renewal date.</li>
            <li>Pay-per-event fees are non-refundable once an event is created/activated.</li>
            <li>Marketplace purchases and contestant entry fees are processed through Stripe; refunds are handled per the seller&apos;s/event&apos;s refund policy.</li>
            <li>You are responsible for any taxes applicable to your payments.</li>
          </ul>
          <p style={{ margin: '16px 0 0 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Marketplace Seller Fees</p>
          <p style={{ margin: '8px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            <strong>Crown Hub charges a 10% transaction fee on each sale (excluding tax).</strong> The fee applies to the total sale amount (item price + shipping). Payment processing (~2.9%) is included in the buyer&apos;s total. High-volume sellers may qualify for lower fees (8% at $10,000+ in lifetime sales, 6% at $50,000+). No listing fee applies initially. Fee revenue supports platform moderation, promotion, seller protections, and tools to help your listings succeed.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>6. Prohibited Conduct</h2>
          <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.95)' }}>You agree not to:</p>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Use the Service for any illegal purpose or in violation of any law</li>
            <li>Harass, bully, impersonate, or harm others</li>
            <li>Upload viruses, malware, or disruptive code</li>
            <li>Scrape, copy, or extract data without permission</li>
            <li>Interfere with the Service&apos;s operation or security</li>
            <li>Attempt to gain unauthorized access to accounts or systems</li>
            <li>Use automated means to access or judge/vote excessively</li>
            <li>Sell, transfer, or share your account</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>7. Intellectual Property</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            The Service, including logos, design, text, software, and the &quot;Crown Hub&quot; name and mark, are owned by Crown Hub or its licensors and protected by copyright, trademark, and other laws. You may not copy, modify, distribute, or create derivative works without express written permission.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>8. Termination</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We may suspend or terminate your access at any time for violation of these Terms, illegal activity, or to protect the Service or users. Upon termination, your right to use the Service ends immediately. Event data may be deleted permanently when an event is finished (director action).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>9. Disclaimers</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            THE SERVICE IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE SERVICE WILL BE ERROR-FREE, SECURE, OR UNINTERRUPTED.
          </p>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Scoring, judging, and results are provided by users/directors/judges—we are not responsible for their accuracy, fairness, or outcomes.
          </p>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Marketplace transactions occur between users and sellers—we are not a party to those contracts and disclaim liability for product/service quality, delivery, or disputes.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>10. Limitation of Liability</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            TO THE MAXIMUM EXTENT PERMITTED BY LAW, CROWN HUB SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING LOSS OF PROFITS, DATA, GOODWILL, OR PERSONAL INJURY, EVEN IF ADVISED OF THE POSSIBILITY. OUR TOTAL LIABILITY SHALL NOT EXCEED THE AMOUNT YOU PAID US IN THE TWELVE (12) MONTHS PRECEDING THE CLAIM (OR $100 IF NO PAYMENT WAS MADE).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>11. Indemnification</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            You agree to indemnify, defend, and hold harmless Crown Hub, its affiliates, officers, directors, employees, and agents from any claims, liabilities, damages, losses, and expenses (including reasonable attorneys&apos; fees) arising from your use of the Service, violation of these Terms, or infringement of third-party rights.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>12. Dispute Resolution</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            These Terms are governed by the laws of the State of Alabama, USA, without regard to conflict of law principles.
          </p>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            Any dispute arising out of or relating to these Terms or the Service shall be resolved exclusively in the state or federal courts located in Jefferson County, Alabama. You consent to the personal jurisdiction of those courts.
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            For users in the EU/UK: Mandatory consumer rights under local law are not affected. Disputes may also be submitted to the European Online Dispute Resolution platform.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>13. Changes to Terms</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We may update these Terms from time to time. We will notify you of material changes via in-app notice, email, or posting the updated date. Continued use after changes constitutes acceptance.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>14. Contact Us</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Questions or concerns:<br />
            Email: <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a><br />
            Crown Hub<br />
            Cleveland, Alabama, USA
          </p>
          <p style={{ margin: '20px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            Thank you for being part of the Crown Hub community. Let&apos;s make every pageant unforgettable—responsibly and respectfully.
          </p>
        </div>

        <Link to="/" style={backLinkStyle}>← Back to Crown Hub</Link>
      </div>
    </div>
  )
}
