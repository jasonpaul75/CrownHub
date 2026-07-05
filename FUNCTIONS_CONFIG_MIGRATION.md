# Firebase functions.config() Migration Plan

**Deadline:** March 2027 (Firebase deprecation)

## Overview

Firebase `functions.config()` is deprecated. Cloud Functions should migrate to **Secret Manager** for storing sensitive configuration. This document outlines the migration plan for Crown Hub's Firebase Functions.

## Current usage (2026 update)

All configuration is loaded in **`functions/runtimeConfig.js`**:

1. **`process.env`** is checked first (recommended for production going forward: GCP environment variables on each function, CI/CD secrets, or 2nd gen Secret Manager).
2. If unset, **`functions.config()`** is used once per missing key (deprecated; logs a single startup warning).

Map legacy `firebase functions:config:set` paths to env names:

| `process.env` | Legacy `functions.config()` |
|---------------|----------------------------|
| `STRIPE_SECRET_KEY` | `stripe.secret` |
| `STRIPE_WEBHOOK_SECRET` | `stripe.webhook_secret` |
| `STRIPE_PRICE_ID` | `stripe.price_id` |
| `STRIPE_ONE_TIME_PRICE_ID` | `stripe.one_time_price_id` |
| `STRIPE_CONNECT_CLIENT_ID` | `stripe.connect_client_id` |
| `RESEND_API_KEY` | `resend.api_key` |
| `RESEND_FROM` | `resend.from` |
| `RESEND_SUPPORT_TO` | `resend.support_to` |
| `APP_URL` | `app.url` |
| `TWILIO_ACCOUNT_SID` | `twilio.account_sid` |
| `TWILIO_AUTH_TOKEN` | `twilio.auth_token` |
| `TWILIO_FROM_NUMBER` | `twilio.from_number` |

**Local emulator:** copy `functions/.env.example` to `functions/.env` and fill values. With `firebase emulators:start --only functions`, `FUNCTIONS_EMULATOR` is set and `dotenv` loads `functions/.env`.

## Migration Steps

### 1. Create Secrets in Secret Manager

```bash
# Stripe
firebase functions:secrets:set STRIPE_SECRET_KEY
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
firebase functions:secrets:set STRIPE_PRICE_ID
firebase functions:secrets:set STRIPE_ONE_TIME_PRICE_ID
firebase functions:secrets:set STRIPE_CONNECT_CLIENT_ID

# Resend
firebase functions:secrets:set RESEND_API_KEY
firebase functions:secrets:set RESEND_FROM
firebase functions:secrets:set RESEND_SUPPORT_TO

# App URL (prefer defineString / env in v2 — not a secret)
# TWILIO_* below only if using station SMS
firebase functions:secrets:set TWILIO_ACCOUNT_SID
firebase functions:secrets:set TWILIO_AUTH_TOKEN
firebase functions:secrets:set TWILIO_FROM_NUMBER
```

Each command will prompt for the secret value (or use `--data-file` for bulk).

### 2. Upgrade to 2nd Generation Functions

Secret Manager requires **2nd gen** Cloud Functions. Update `firebase.json`:

```json
{
  "functions": {
    "source": "functions",
    "runtime": "nodejs22"
  }
}
```

And in each function definition, use the 2nd gen signature:

```javascript
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https')
const { onDocumentWritten } = require('firebase-functions/v2/firestore')
const { defineSecret } = require('firebase-functions/params')
```

### 3. Use defineSecret for Runtime Access

```javascript
const stripeSecret = defineSecret('STRIPE_SECRET_KEY')
const resendApiKey = defineSecret('RESEND_API_KEY')
const resendFrom = defineSecret('RESEND_FROM')
const resendSupportTo = defineSecret('RESEND_SUPPORT_TO')
// ... etc.

exports.myFunction = onCall(
  { secrets: [stripeSecret, resendApiKey, resendFrom, resendSupportTo] },
  async (req, res) => {
    const secret = stripeSecret.value()
    // use secret
  }
)
```

### 4. Update functions — remove legacy fallback

- After 2nd gen migration, delete `functions.config()` usage from `runtimeConfig.js` and rely on `defineSecret` / env only.
- Then run `firebase functions:config:unset` for old namespaces (see step 5).

### 5. Remove firebase functions:config

After migration and verification:

```bash
firebase functions:config:unset stripe
firebase functions:config:unset resend
firebase functions:config:unset app
firebase functions:config:unset twilio
```

## Constraints

- **No in-place upgrade:** Firebase does not support converting 1st gen to 2nd gen in place. Plan for a maintenance window or blue/green deploy.
- **All functions in a project** share the same gen; you cannot mix 1st and 2nd gen in one project.
- **Local development:** Use `.env` or `.secret.local` for local runs; `firebase emulators:start` with `--only functions` will need secrets configured.

## Timeline

| Phase | Target | Notes |
|-------|--------|-------|
| Plan | Done | This document |
| Create secrets | Q2 2026 | Add secrets to Secret Manager |
| Code changes | Q3 2026 | 2nd gen + defineSecret (env-first module + legacy fallback: **done** in `runtimeConfig.js`) |
| Test | Q4 2026 | Staging, Stripe test mode |
| Deploy | Q1 2027 | Before March 2027 cutoff |
| Cleanup | Post-deploy | Remove `functions.config()` fallback from `runtimeConfig.js` |

## References

- [Firebase: Use Secret Manager](https://firebase.google.com/docs/functions/config-env#secret-manager)
- [Cloud Functions 2nd gen](https://firebase.google.com/docs/functions/2nd-gen)
- [functions.config() deprecation](https://firebase.google.com/support/release-notes/functions)
