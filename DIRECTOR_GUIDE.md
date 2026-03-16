# Director Quick-Start Guide: Running Your Pageant with Crown Hub 👑

Hey Director! 👋 Welcome to making your event shine brighter than ever. Crown Hub handles the judging, store, tickets, and more so you can focus on the glamour and excitement. Let's get you set up step by step.

---

## 1. Getting Started – Create Your First Event

Ready to bring your pageant to life?

- Sign in to the app as a Director (you'll need Director access – start with our free trial or choose your subscription/pay-per-event plan).
- Head to your Director Dashboard.
- Fill in the basics: Event Name, Date, Location, and Schedule (optional – add times for rounds if you like!).
- Tap **Create Event**.

Boom! You'll land right on your new event's settings page. Easy, right? Let's build from there.

---

## 2. Event Setup – Add Contestants, Judges, Areas & Divisions

This is where the magic happens – customize everything to fit your pageant perfectly.

### Contestants

- Add them manually (name + optional photo), or let them sign up themselves via your public store (super convenient!).
- → Go to **View Contestants** to manage, assign divisions, and set competition areas.

### Judges

- Add by name – the app auto-assigns them numbers (Judge #1, #2, etc.).
- Each gets their own easy scoring link (no login needed – just copy & share!).

### Areas (Competition Categories)

- Add sections like Interview, Talent, Evening Gown, etc.
- Set whether they're **Mandatory** or **Optional**, adjust **Weights** (importance), and define **Criteria** for judges to score against.

### Divisions

- Create groups like Teen, Miss, Ms, etc.
- Assign contestants and judges to each.

### Scoring Basics

- Set your score range (e.g., 0.1–10.0).
- You can also apply point deductions per contestant/area with notes for transparency.

**Pro tip:** Take it one section at a time – start with contestants and divisions, then add areas.

---

## 3. Store Setup – Sell Merch, Services & Contestant Entries

Your built-in storefront makes money easy (and payments go straight to your bank via Stripe).

1. In **Event Settings** → **Event Store**, toggle **Enable Public Store**.
2. First time? Tap **Connect Stripe** and complete quick onboarding (add your bank details for payouts – Stripe handles the rest and takes their small fee).

**Share the Store** — Copy the link and promote it! Preview it yourself to see what fans/contestants experience.

**Add Merch & Services** — Products (gowns, accessories) or services (headshots, coaching) with name, price, description, and image.

**Contestant Sign-Ups** — Enable this, set an entry fee ($0 if free), and contestants fill out the form. Paid entries process through Stripe.

All orders and sign-ups appear in one spot – more on that below.

---

## 4. Event Tickets – Sell & Scan Entry

Make entry smooth and secure.

- In **Event Store** → **Event Tickets**, add types (e.g., Main Event, Prelims, Finals, VIP).
- Buyers get QR codes emailed instantly.
- At the door: Open the **Ticket Scanner** in the app – scan to validate (green = good to go, red = invalid/used).

Simple and professional!

---

## 5. Orders – Keep Track of Everything

See every purchase and sign-up at a glance.

- Go to **Event Settings** → **Event Store** → **View Orders** (or from Director dashboard → your event → **Orders**).
- View **Store Orders** (merch/services) and **Contestant Sign-Ups**.
- Search by name/email/item, filter by date.
- Export CSV files or print/save PDFs for records.

Great for reconciling payments or following up!

---

## 6. Judge Stations – Easy Scoring for Your Panel

No logins, no hassle – judges use tablets or laptops.

1. In **Event Settings** → **Judges**.
2. Tap **Copy Station Link** for each judge.
3. Share the link – open it on their device (it's tied to that judge automatically).

Links last 24 hours for security. (Note: Anonymous auth needs to be enabled in Firebase if issues arise.)

Judges score → tap **Finish Scoring** when done. Results update for you instantly!

---

## 7. Scores & Results – See Who Shines

Everything comes together here.

- Go to **Director** → your event → **View Scores**.
- See rankings per area and division.
- Dive into **Judges Matrix** (scores by judge/area/contestant) or **Raw Data** (every score, totals, breakdowns).
- Print or save PDFs for announcements/official records.

Celebrate your winners with confidence!

---

## 8. Social Feed – Keep the Excitement Going

Build buzz and community.

- In **Event Settings** → **Social Feed**.
- Post updates, photos, announcements – they appear in the attendee/user portal.

Perfect for behind-the-scenes, reminders, or winner shoutouts!

---

## 9. Finish Event – Wrap It Up Cleanly

When the crowns are handed out and the lights go down:

1. Go to **Event Settings** → **Finish Event**.
2. Confirm to permanently close and delete the event/data.

**For pay-per-event Directors:** You'll pay the one-time fee again for your next event. Monthly subscribers? Keep creating unlimited events while active!

---

## You've got this! 👑

If anything feels tricky, tap the support icon in the app – we're here to help make your pageant unforgettable.

Ready to create your event? Jump in and let's crown some stars! ✨

---

## Related docs

| Topic | File |
|-------|------|
| Stripe billing (director subscriptions) | `STRIPE_BILLING_SETUP.md` |
| Store webhook, Connect | `EVENT_STORE_IMPLEMENTATION.md` |
| Judge stations | `JUDGE_STATIONS_SETUP.md` |
| Email confirmations | `EMAIL_SETUP.md` |
| Firestore rules | `FIRESTORE_RULES_DEPLOY.md` |
| Ops checklist (webhooks, payouts, logs) | `OPS_CHECKLIST.md` |
