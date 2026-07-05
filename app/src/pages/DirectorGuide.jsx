import { useNavigate, Link } from 'react-router-dom'
import { cardGlass, btnSecondary } from '../theme'

const box = { marginBottom: 24, padding: 24, ...cardGlass, borderRadius: 20, textAlign: 'left' }
const navBtn = { ...btnSecondary, fontSize: 14, padding: '8px 16px' }
const tocItem = { display: 'block', marginBottom: 8, color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontSize: 14 }
const linkStyle = { color: 'var(--ch-gold-light)', textDecoration: 'underline' }

export default function DirectorGuide() {
  const navigate = useNavigate()

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 800, width: '100%', margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <button onClick={() => navigate('/director')} style={navBtn}>
          ← Director dashboard
        </button>
        <Link to="/director/quick-start" style={{ ...navBtn, marginLeft: 8 }}>Quick Start →</Link>
      </div>

      <h1 style={{ margin: '0 0 8px 0' }}>Director Quick-Start Guide: Running Your Pageant with Crown Hub 👑</h1>
      <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)', fontSize: 15, lineHeight: 1.5 }}>
        Hey Director! 👋 Welcome to making your event shine brighter than ever. Crown Hub handles the judging, store, tickets, and more so you can focus on the glamour and excitement. Let&apos;s get you set up step by step.
      </p>

      <div style={{ ...box, marginTop: 24 }}>
        <h2 style={{ marginTop: 0, fontSize: 16, color: 'var(--ch-gold)' }}>Table of contents</h2>
        <a href="#getting-started" style={tocItem}>1. Getting Started – Create Your First Event</a>
        <a href="#event-setup" style={tocItem}>2. Event Setup – Contestants, Judges, Areas & Divisions</a>
        <a href="#store-setup" style={tocItem}>3. Store Setup – Sell Merch, Services & Contestant Entries</a>
        <a href="#event-tickets" style={tocItem}>4. Event Tickets – Sell & Scan Entry</a>
        <a href="#orders" style={tocItem}>5. Orders – Keep Track of Everything</a>
        <a href="#judge-stations" style={tocItem}>6. Judge Stations – Easy Scoring for Your Panel</a>
        <a href="#scores" style={tocItem}>7. Scores & Results – See Who Shines</a>
        <a href="#social-feed" style={tocItem}>8. Social Feed – Keep the Excitement Going</a>
        <a href="#finish-event" style={tocItem}>9. Finish Event – Wrap It Up Cleanly</a>
      </div>

      <div id="getting-started" style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>1. Getting Started – Create Your First Event</h2>
        <p>Ready to bring your pageant to life?</p>
        <ul style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li>Sign in to the app as a Director (you&apos;ll need Director access – start with our free trial or choose your subscription/pay-per-event plan).</li>
          <li>Head to your Director Dashboard.</li>
          <li>Fill in the basics: Event Name, Date, and Location. Add a Schedule from the event landing page after creating.</li>
          <li>Tap <strong>Create Event</strong>.</li>
        </ul>
        <p style={{ margin: '12px 0 0 0' }}>Boom! You&apos;ll land right on your new event&apos;s settings page. Easy, right? Let&apos;s build from there.</p>
      </div>

      <div id="event-setup" style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>2. Event Setup – Add Contestants, Judges, Areas & Divisions</h2>
        <p>This is where the magic happens – customize everything to fit your pageant perfectly.</p>
        <h3 style={{ fontSize: 16 }}>Contestants</h3>
        <p>Add them manually (name + optional photo), or let them sign up themselves via your public store (super convenient!). → Go to <strong>View Contestants</strong> to manage, assign divisions, and set competition areas.</p>
        <h3 style={{ fontSize: 16 }}>Judges</h3>
        <p>Add by name – the app auto-assigns them numbers (Judge #1, #2, etc.). Each gets their own easy scoring link (no login needed – just copy & share!).</p>
        <h3 style={{ fontSize: 16 }}>Areas (Competition Categories)</h3>
        <p>Add sections like Interview, Talent, Evening Gown, etc. Set whether they&apos;re <strong>Mandatory</strong> or <strong>Optional</strong>, adjust <strong>Weights</strong> (importance), and define <strong>Criteria</strong> for judges to score against.</p>
        <h3 style={{ fontSize: 16 }}>Divisions</h3>
        <p>Create groups like Teen, Miss, Ms, etc. Assign contestants and judges to each.</p>
        <h3 style={{ fontSize: 16 }}>Scoring Basics</h3>
        <p>Set your score range (e.g., 0.1–10.0). You can also apply point deductions per contestant/area with notes for transparency.</p>
        <p><strong>Pro tip:</strong> Take it one section at a time – start with contestants and divisions, then add areas.</p>
      </div>

      <div id="store-setup" style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>3. Store Setup – Sell Merch, Services & Contestant Entries</h2>
        <p>Your built-in storefront makes money easy (and payments go straight to your bank via Stripe).</p>
        <ol style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li>In <strong>Event Settings</strong> → <strong>Event Store</strong>, toggle <strong>Enable Public Store</strong>.</li>
          <li>First time? Tap <strong>Connect Stripe</strong> and complete quick onboarding (add your bank details for payouts – Stripe handles the rest and takes their small fee).</li>
        </ol>
        <p><strong>Share the Store</strong> — Copy the link and promote it! Preview it yourself to see what fans/contestants experience.</p>
        <p><strong>Add Merch & Services</strong> — Products (gowns, accessories) or services (headshots, coaching) with name, price, description, and image.</p>
        <p><strong>Contestant Sign-Ups</strong> — Enable this, set an entry fee ($0 if free), and contestants fill out the form. Paid entries process through Stripe.</p>
        <p>All orders and sign-ups appear in one spot – more on that below.</p>
      </div>

      <div id="event-tickets" style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>4. Event Tickets – Sell & Scan Entry</h2>
        <p>Make entry smooth and secure.</p>
        <ul style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li>In <strong>Event Store</strong> → <strong>Event Tickets</strong>, add types (e.g., Main Event, Prelims, Finals, VIP).</li>
          <li>Buyers get QR codes emailed instantly.</li>
          <li>At the door: Open the <strong>Ticket Scanner</strong> in the app – scan to validate (green = good to go, red = invalid/used).</li>
        </ul>
        <p>Simple and professional!</p>
      </div>

      <div id="orders" style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>5. Orders – Keep Track of Everything</h2>
        <p>See every purchase and sign-up at a glance.</p>
        <ul style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li>Go to <strong>Event Settings</strong> → <strong>Event Store</strong> → <strong>View Orders</strong> (or from Director dashboard → your event → <strong>Orders</strong>).</li>
          <li>View <strong>Store Orders</strong> (merch/services) and <strong>Contestant Sign-Ups</strong>.</li>
          <li>Search by name/email/item, filter by date.</li>
          <li>Export CSV files or print/save PDFs for records.</li>
        </ul>
        <p>Great for reconciling payments or following up!</p>
      </div>

      <div id="judge-stations" style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>6. Judge Stations – Easy Scoring for Your Panel</h2>
        <p>No logins, no hassle – judges use tablets or laptops.</p>
        <ol style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li>In <strong>Event Settings</strong> → <strong>Judges</strong>.</li>
          <li>Tap <strong>Copy Station Link</strong> for each judge.</li>
          <li>Share the link – open it on their device (it&apos;s tied to that judge automatically).</li>
        </ol>
        <p>Links last 24 hours for security. (Note: Anonymous auth needs to be enabled in Firebase if issues arise.)</p>
        <p>Judges score → tap <strong>Finish Scoring</strong> when done. Results update for you instantly!</p>
      </div>

      <div id="scores" style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>7. Scores & Results – See Who Shines</h2>
        <p>Everything comes together here.</p>
        <ul style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li>Go to <strong>Director</strong> → your event → <strong>View Scores</strong>.</li>
          <li>See rankings per area and division.</li>
          <li>Dive into <strong>Judges Matrix</strong> (scores by judge/area/contestant) or <strong>Raw Data</strong> (every score, totals, breakdowns).</li>
          <li>Print or save PDFs for announcements/official records.</li>
        </ul>
        <p>Celebrate your winners with confidence!</p>
      </div>

      <div id="social-feed" style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>8. Social Feed – Keep the Excitement Going</h2>
        <p>Build buzz and community.</p>
        <p>In <strong>Event Settings</strong> → <strong>Social Feed</strong>. Post updates, photos, announcements – they appear in the attendee/user portal.</p>
        <p>Perfect for behind-the-scenes, reminders, or winner shoutouts!</p>
      </div>

      <div id="finish-event" style={box}>
        <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--ch-gold)' }}>9. Finish Event – Wrap It Up Cleanly</h2>
        <p>When the crowns are handed out and the lights go down:</p>
        <ol style={{ margin: '0 0 0 20px', padding: 0 }}>
          <li>Go to <strong>Event Settings</strong> → <strong>Finish Event</strong>.</li>
          <li>A warning will appear: all event data (contestants, judges, scores, areas, store, tickets, orders, posts) will be permanently deleted upon confirmation. Judges are event-specific — no judge retention.</li>
          <li>Confirm to permanently close and delete the event and all its data.</li>
        </ol>
        <p><strong>For pay-per-event Directors:</strong> You&apos;ll pay the one-time fee again for your next event. Monthly subscribers? Keep creating unlimited events while active!</p>
      </div>

      <p style={{ marginTop: 24, color: 'rgba(255,255,255,0.95)', fontSize: 16 }}>
        You&apos;ve got this! 👑 If anything feels tricky, tap the support icon in the app – we&apos;re here to help make your pageant unforgettable.
      </p>
      <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>
        Ready to create your event? Jump in and let&apos;s crown some stars! ✨
      </p>
      <p style={{ marginTop: 24, color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
        <Link to="/director/quick-start" style={linkStyle}>← Quick Start checklist</Link>
      </p>
    </div>
  )
}
