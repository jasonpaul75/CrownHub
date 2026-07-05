# Crown Hub — deploy runbook

Quick reference for shipping changes to production. Adjust project IDs and hosting targets to match your Firebase project.

## Configure & deploy (documentation map)

| Topic | Doc |
|-------|-----|
| **Commands & release checklist** | This file (`DEPLOY_RUNBOOK.md`) |
| **Firebase web config (client)** | `app/WHERE_TO_PASTE_FIREBASE.md` |
| **App Check (reCAPTCHA + enforcement)** | `app/APP_CHECK_SETUP.md` |
| **Cloud Functions env / Secret Manager migration** | `FUNCTIONS_CONFIG_MIGRATION.md`, `functions/.env.example`, `functions/runtimeConfig.js` |
| **Stripe billing & Connect** | `STRIPE_BILLING_SETUP.md` |
| **Email (Resend)** | `EMAIL_SETUP.md` |
| **Judge stations / tablet links** | `JUDGE_STATIONS_SETUP.md` |
| **Firestore rules deploy** | `FIRESTORE_RULES_DEPLOY.md` |
| **Mobile / Capacitor** | `app/MOBILE_SETUP.md` |

## Prerequisites

- [Firebase CLI](https://firebase.google.com/docs/cli) installed and logged in: `firebase login`
- **Default project:** repo includes `.firebaserc` with `crown-hub-586a9`. Override anytime with `firebase use <project-id>`.
- Node.js for `app/` and `functions/` (Functions declare Node **22** in `functions/package.json` and `firebase.json` → `nodejs22`)

## Web app (Hosting)

Hosting serves **`app/dist`** (see `firebase.json`).

```bash
cd app
npm install
npm run lint
npm test
npm run build
cd ..
firebase deploy --only hosting
```

## Firestore rules / indexes

After editing `firestore.rules` or `firestore.indexes.json`:

```bash
firebase deploy --only firestore
```

## Cloud Functions

After editing `functions/`:

```bash
cd functions
npm install
cd ..
firebase deploy --only functions
```

Secrets and env: **`functions/runtimeConfig.js`** (env first, legacy `functions.config()` fallback). Local: `functions/.env` from `.env.example`. Production: plan migration to env or Secret Manager per `FUNCTIONS_CONFIG_MIGRATION.md`.

## Smoke tests (no emulators)

From `app/`:

```bash
npm test
```

Runs Node’s built-in test runner on `src/scoringUtils.test.mjs` (scoring normalization).

## Full stack (typical release)

```bash
cd app && npm run lint && npm test && npm run build && cd ..
firebase deploy
```

Or combine only what changed, e.g. `firebase deploy --only hosting,functions,firestore`.

## Post-deploy checks

- Open the Hosting URL from the CLI output; smoke-test login and one director path.
- If Stripe or webhooks changed: confirm Dashboard webhook URL and signing secret match production.

## App Check (production)

Ensure `VITE_APP_CHECK_RECAPTCHA_SITE_KEY` is set in the build environment and enforcement is configured in Firebase Console → App Check. See `app/APP_CHECK_SETUP.md`.
