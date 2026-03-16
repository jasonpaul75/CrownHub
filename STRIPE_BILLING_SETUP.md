# Stripe Billing Setup for Crown Hub

Director subscriptions use Stripe Checkout. Follow these steps to enable billing.

## 1. Create a Stripe account

1. Go to [stripe.com](https://stripe.com) and sign up
2. Complete account setup (you can use test mode first)

## 2. Create products

**Monthly subscription (required):**
1. Stripe Dashboard → **Products** → **Add product**
2. Name: e.g. "Director Portal"
3. Pricing: **Recurring** (monthly or yearly)
4. Set your price → copy the **Price ID** (`price_...`)

**Pay-per-event (optional):**
1. Add another product for one-time purchase
2. Pricing: **One time**
3. Set your price → copy the **Price ID** (`price_...`)

## 3. Configure Firebase Functions

```powershell
firebase functions:config:set stripe.secret="sk_..." stripe.webhook_secret="whsec_..." stripe.price_id="price_..." stripe.one_time_price_id="price_..."
```

- **stripe.secret**: Secret key from Stripe
- **stripe.price_id**: Monthly subscription Price ID
- **stripe.one_time_price_id**: Pay-per-event Price ID (omit if not using)
- **stripe.webhook_secret**: From step 4

## 4. Set up the webhook

1. Deploy functions first: `firebase deploy --only functions`
2. Copy the `stripeWebhook` URL (e.g. `https://us-central1-crown-hub-586a9.cloudfunctions.net/stripeWebhook`)
3. In Stripe Dashboard → **Developers** → **Webhooks** → **Add endpoint**
4. Endpoint URL: paste the stripeWebhook URL
5. Events to send: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
6. Click **Add endpoint**
7. Copy the **Signing secret** (starts with `whsec_`)
8. Set it: `firebase functions:config:set stripe.webhook_secret="whsec_..."`
9. Redeploy: `firebase deploy --only functions`

## 5. Test (test mode)

1. Use Stripe test keys (`sk_test_...`)
2. Use test card: `4242 4242 4242 4242`
3. Sign up as a director, hit the paywall, choose "Monthly subscription" or "Pay per event"
4. Complete checkout → you should get access automatically

## Flow

- **Director** chooses monthly or pay-per-event on paywall → redirects to Stripe Checkout
- **After payment** → Stripe sends webhook → Cloud Function sets `directorAccess: 'paid'`
- **Subscription cancelled/expired** → webhook sets `directorAccess: null`
- **Admin** can still grant free access manually (overrides paid)
