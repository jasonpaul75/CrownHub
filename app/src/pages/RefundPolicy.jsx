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

export default function RefundPolicy() {
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/" style={backLinkStyle}>← Back to Crown Hub</Link>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Crown Hub Refund Policy
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          Last Updated: March 11, 2026
        </p>

        <div style={sectionStyle}>
          <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.95)' }}>
            This Refund Policy explains the terms under which refunds may be issued for payments made through the Crown Hub mobile application (&quot;App&quot;), including director subscriptions (monthly or pay-per-event), marketplace purchases, contestant entry fees, event tickets, and any other paid features or services.
          </p>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            Crown Hub is committed to transparency and fairness. However, due to the digital and time-sensitive nature of our services (real-time event management, judging, scoring, and access to live features), most payments are non-refundable except in the limited circumstances described below.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>1. General Refund Principles</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>All payments are processed securely through Stripe. Crown Hub does not store full payment card details.</li>
            <li>Refunds, when approved, are issued back to the original payment method via Stripe and may take 5–10 business days to appear in your account (depending on your bank or card issuer).</li>
            <li>Refunds are issued at our sole discretion unless required by applicable consumer protection laws (e.g., mandatory cooling-off periods in certain jurisdictions).</li>
            <li>No refunds will be issued for partial use of a service, dissatisfaction with event outcomes (e.g., judging results, contestant placement), or changes in personal circumstances.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>2. Director Subscriptions &amp; Access Fees</h2>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Monthly Subscription</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Monthly subscriptions auto-renew and are billed in advance.</li>
            <li>You may cancel your subscription at any time through the App settings &gt; Subscriptions. Cancellation takes effect at the end of the current billing period—no prorated refund for the remaining days.</li>
            <li>No refunds are provided for the current billing period once payment has been processed.</li>
            <li>If you cancel and later wish to reactivate, you will be charged the then-current monthly rate.</li>
          </ul>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Pay-Per-Event Access</p>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>The per-event fee is a one-time, non-refundable payment required to create, activate, and manage a specific pageant event.</li>
            <li>No refunds will be issued once the event is created or any event features (judging links, store, tickets, etc.) are enabled/used.</li>
            <li>If you do not complete event setup or decide not to proceed after payment, the fee remains non-refundable due to system activation and resource allocation.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>3. Marketplace Purchases &amp; Contestant Entry Fees</h2>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Marketplace Transactions (gowns, accessories, coaching services, headshots, etc.):</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Purchases are made directly between you (buyer) and the seller (director or third-party provider).</li>
            <li>Refunds are governed by the individual seller&apos;s refund policy listed on their product/service page.</li>
            <li>Crown Hub is not a party to the transaction and does not mediate or guarantee refunds unless the item/service was not delivered as described and the seller refuses reasonable resolution.</li>
            <li>In such cases, contact <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a> within 14 days of purchase with evidence (e.g., screenshots, communication with seller). We may facilitate a review but cannot force a refund.</li>
          </ul>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Contestant Entry Fees (paid through a director&apos;s event store):</p>
          <ul style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Entry fees are set and collected by the pageant director.</li>
            <li>Refunds are subject to the director&apos;s specific refund policy for their event (e.g., full refund if withdrawn before a deadline, no refund after contestant check-in).</li>
            <li>Crown Hub does not issue refunds for entry fees unless directed by the event organizer.</li>
          </ul>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>Event Tickets (purchased for attendee entry):</p>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Ticket sales are managed by the director via the event store.</li>
            <li>Refunds are at the director&apos;s discretion and follow their event-specific policy.</li>
            <li>Crown Hub does not process ticket refunds directly.</li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>4. Exceptions &amp; Mandatory Refunds</h2>
          <p style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.95)' }}>
            We will issue a full refund (excluding any Stripe processing fees we cannot recover) in these cases:
          </p>
          <ul style={{ margin: '0 0 12px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li><strong>Technical Failure Attributable to Crown Hub:</strong> If a paid feature (e.g., judging system, store, scoring results) is completely unavailable due to our platform error for a significant portion of the event, and we cannot resolve it promptly.</li>
            <li><strong>Unauthorized Charge:</strong> If a payment was made without your authorization (e.g., account compromise), report immediately—refunds are handled through Stripe dispute processes.</li>
            <li><strong>Legal Requirement:</strong> Where required by applicable law (e.g., 14-day cooling-off period for digital services in certain EU countries, or other consumer protection rules), we will honor statutory refund rights.</li>
          </ul>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            To request a refund under these exceptions, email <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a> with your account details, transaction ID, and explanation within 30 days of the charge.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>5. How to Request a Refund</h2>
          <ol style={{ margin: '0 0 16px 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Open the Crown Hub App.</li>
            <li>Go to Settings &gt; Payments &amp; Subscriptions (or Marketplace Orders for purchases).</li>
            <li>Locate the relevant transaction.</li>
            <li>If eligible per this policy, tap &quot;Request Refund&quot; (where available) or contact <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a> directly.</li>
            <li>Provide: Order/transaction ID, date, reason, and any supporting evidence.</li>
          </ol>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            We review refund requests within 7 business days and will notify you of the decision.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>6. Contact Us</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            For refund questions or assistance:<br />
            Email: <a href="mailto:support@crownhub.app" style={{ color: gold, textDecoration: 'underline' }}>support@crownhub.app</a><br />
            Subject Line: Refund Request – [Transaction ID or Event Name]
          </p>
          <p style={{ margin: '20px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            We appreciate your understanding that many of our services are digital, event-specific, and time-bound. Thank you for being part of the Crown Hub community—we&apos;re here to help make your pageant experience as smooth and fair as possible! 👑
          </p>
        </div>

        <Link to="/" style={backLinkStyle}>← Back to Crown Hub</Link>
      </div>
    </div>
  )
}
