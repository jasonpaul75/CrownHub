# Email confirmations (Resend)

Contestant sign-ups receive a confirmation email ("You're registered for {event name}!") when you configure Resend. **Ticket purchases** also use Resend — customers receive an email with QR codes for each ticket. Without Resend, no ticket emails are sent (but tickets are still created in Firestore).

## Setup

1. **Create a Resend account** at [resend.com](https://resend.com) (free tier: 100 emails/day).

2. **Verify your domain** in Resend Dashboard → Domains. Until verified, you can use `onboarding@resend.dev` for testing (limited).

3. **Create an API key** in Resend Dashboard → API Keys.

4. **Configure Firebase Functions:**
   ```bash
   firebase functions:config:set resend.api_key="re_xxxx" resend.from="Crown Hub <noreply@yourdomain.com>"
   ```

   **Contact Support** (director hamburger menu → Contact Support): Add your email to receive support requests:
   ```bash
   firebase functions:config:set resend.support_to="your@email.com"
   ```

   For testing without a verified domain:
   ```bash
   firebase functions:config:set resend.api_key="re_xxxx" resend.from="Crown Hub <onboarding@resend.dev>"
   ```

5. **Deploy:**
   ```bash
   firebase deploy --only functions
   ```

If Resend is not configured:
- Contestant sign-ups still work — no confirmation email is sent.
- Ticket purchases still work — tickets are created and can be validated via the scanner, but no QR email is sent.
- Store checkout receipts are sent by Stripe automatically (payment receipt only, not ticket QRs).
