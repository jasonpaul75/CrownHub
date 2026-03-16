# Crown Hub — Ops & Monitoring Checklist

Periodic checks for platform administrators.

---

## Stripe Dashboard

### Webhooks
- **Developers** → **Webhooks**
- Confirm endpoint is active and receiving events
- Check for failed deliveries (red indicators)
- If failures: retry or fix the endpoint; verify `stripe.webhook_secret` in Functions config

### Connect payouts
- **Connect** → **Express**
- Review connected accounts (directors) if needed
- **Payments** → confirm charges and destination transfers
- **Payouts** → verify payouts to director bank accounts are processing

---

## Firebase Console

### Functions logs
- **Functions** → select a function → **Logs**
- Look for errors (red) or warnings (yellow)
- Key functions: `stripeWebhook`, `completeStoreCheckout`, `completeContestantSignup`, `resetPaidOneTimeAfterFinish`
- Set up alerts for repeated failures if desired

### Firestore usage
- **Firestore** → **Usage** tab
- Monitor reads/writes and storage
- Stay within your plan limits; scale up if approaching quota

---

## Deprecation (March 2027)

`functions.config()` is deprecated. Migration to Secret Manager requires upgrading to 2nd gen functions, which Firebase does not yet support in-place. Until then, config remains in `functions.config()` with `process.env` fallback. Plan migration before March 2027.

---

## Related docs

| Topic | File |
|-------|------|
| Stripe billing setup | `STRIPE_BILLING_SETUP.md` |
| Store webhook, Connect | `EVENT_STORE_IMPLEMENTATION.md` |
| Firestore rules deploy | `FIRESTORE_RULES_DEPLOY.md` |
