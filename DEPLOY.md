# Crown Hub Deployment Guide

## Firebase Deploy

```bash
cd app && npm run build
cd .. && firebase use crown-hub-586a9
firebase deploy
```

## FCM VAPID Key (Push Notifications)

Push notifications require `VITE_FCM_VAPID_KEY` to be set at **build time**.

1. Get your key: **Firebase Console** → Project Settings → Cloud Messaging → Web Push certificates → generate or copy the key pair.
2. Create `app/.env` (gitignored) with:
   ```
   VITE_FCM_VAPID_KEY=your-vapid-public-key-here
   ```
3. Rebuild and deploy. The key is baked into the production bundle.

**CI/CD:** Set `VITE_FCM_VAPID_KEY` as an environment variable before running `npm run build`.

**Note:** The VAPID public key is safe to embed in client code. Never commit `.env` or share the private key.
