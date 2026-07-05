# App Check Setup — Step-by-Step (Beginner Friendly)

This guide walks you through turning on App Check for Crown Hub. Do the steps in order.

**Important:** The app treats App Check as **OFF by default** (same as older builds without it). Putting only `VITE_APP_CHECK_RECAPTCHA_SITE_KEY` in `.env` is **not** enough — nothing runs until you set **`VITE_ENABLE_APP_CHECK=true`**. That way a half-finished GCP setup does not break judging.

---

## Step 1: Get a reCAPTCHA v3 Site Key

1. Open your browser and go to: **https://www.google.com/recaptcha/admin**
2. Sign in with your Google account (the one you use for Firebase).
3. Click the **+** (plus) button to create a new site.
4. Fill in:
   - **Label:** `Crown Hub` (or anything you like)
   - **reCAPTCHA type:** Select **reCAPTCHA v3**
   - **Domains:** Add these one at a time (click "Add"):
     - `localhost` (for testing on your computer)
     - `crown-hub-586a9.web.app` (your live site)
     - If you have a custom domain, add that too
5. Accept the terms if asked.
6. Click **Submit**.
7. **Copy the Site Key** (the top one, not the Secret Key). It looks like: `6Lc...` (a long string).
8. **Save it somewhere** — you’ll need it in Step 3.

---

## Step 2: Add the Key to Your Project

1. Open your Crown Hub project in your code editor (Cursor, VS Code, etc.).
2. Go to the `app` folder.
3. Find the file named `.env`.
   - If it **doesn’t exist:** Create a new file named exactly `.env` (nothing before the dot).
   - If it **exists:** Open it.
4. Add these lines (replace `PASTE_YOUR_KEY_HERE` with the key you copied in Step 1):

   ```
   VITE_ENABLE_APP_CHECK=true
   VITE_APP_CHECK_RECAPTCHA_SITE_KEY=PASTE_YOUR_KEY_HERE
   ```

   Example:

   ```
   VITE_ENABLE_APP_CHECK=true
   VITE_APP_CHECK_RECAPTCHA_SITE_KEY=6LcAbCdEfGhIjKlMnOpQrStUvWxYz1234567
   ```

   **Leaving out `VITE_ENABLE_APP_CHECK=true` means App Check stays off** — the judging portal behaves like builds before App Check.

5. Save the file.

---

## Step 3: Register Your App in Firebase App Check

1. Open: **https://console.firebase.google.com**
2. Click your project: **Crown Hub**
3. In the left menu, click **App Check** (under "Build" or in the shortcuts).
4. On the App Check page, click **Apps** (or "Get started" / "Register").
5. Find your **Web app** (the one with your Firebase config — `appId: 1:813928490615:web:...`).
6. Click **Register** (or the three dots → Manage).
7. Choose **reCAPTCHA v3**.
8. Paste the **same Site Key** you used in Step 2.
9. Click **Save** (or **Register**).

---

## Step 4: Restart Your Dev Server and Verify

1. If your app is running, stop it (Ctrl+C in the terminal).
2. In a terminal, go to the `app` folder:

   ```bash
   cd app
   ```

3. Start it again:

   ```bash
   npm run dev
   ```

4. Open your app in the browser (e.g. http://localhost:5173).
5. Open the browser **Developer Console** (F12 → Console tab).
6. With `VITE_ENABLE_APP_CHECK=true`, you should see a console line like `[App Check] Initialized (reCAPTCHA v3)...` — that means it's working.
7. Use the app as normal for a minute — sign in, browse a page or two.
8. Go back to Firebase Console → App Check.
9. After a few minutes you should see **Verified requests** going up (not stuck at 0%).

**If you see** `[App Check] Site key present but App Check not enabled...` — you have a key but not `VITE_ENABLE_APP_CHECK=true`. That is normal if you want App Check **off**.

---

## Step 5: Turn On Enforcement (When You’re Ready)

**Do this only after you see verified requests** (Step 4 worked).

1. Firebase Console → **App Check**
2. Find **Cloud Firestore**
3. Click the three dots (⋮) or **Manage**
4. Switch from **Monitoring** to **Enforce**
5. Repeat for **Storage** and **Authentication** if you use them.

**Important:** Keep **Functions** in Monitoring only. Do NOT enforce App Check on HTTP endpoints like the Stripe webhook.

---

## Step 6: For Production Deployment

Before enabling Enforcement, your live site must have the key and opt-in enabled:

1. Ensure `app/.env` has **`VITE_ENABLE_APP_CHECK=true`** and **`VITE_APP_CHECK_RECAPTCHA_SITE_KEY=...`**.
2. **Rebuild** the app (the key is baked in at build time):
   ```bash
   cd app
   npm run build
   ```
3. Deploy: `firebase deploy` from the project root.
4. Test the live site — use it for a few minutes.
5. Confirm Firebase Console → App Check shows verified requests for your production domain.
6. Only then switch Firestore/Storage/Auth from Monitoring to Enforce.

If you enable Enforcement before the live site has the key in its bundle, users will get blocked.

### CI / Firebase Hosting builds

Both flags are inlined at **build** time. CI must set `VITE_ENABLE_APP_CHECK=true` and `VITE_APP_CHECK_RECAPTCHA_SITE_KEY` only when you deliberately turn on App Check; omit `VITE_ENABLE_APP_CHECK` to ship without it.

---

## Troubleshooting

| Problem | What to try |
|--------|-------------|
| No verified requests | Make sure `.env` has the key and you restarted `npm run dev` |
| Build fails / key undefined | The env variable must start with `VITE_` for Vite to expose it |
| reCAPTCHA errors in console | Add `localhost` to your reCAPTCHA site’s domains |
| App stops working after Enforce | Switch back to Monitoring for that service until you see verified traffic |
| **`appCheck/initial-throttle` (~24h)** | After many 403s the SDK backs off—use another browser/device or wait, then retry. |
| **`exchangeRecaptchaV3Token` 403** (wrong key in GCP) | **Credentials →** open the Browser key matching Firebase **`apiKey`**. Restrictions often cause this—see row below about Management API + App Check APIs. |
| **Console: `exchangeRecaptchaV3Token` 403** (even with correct site key) | Your key may be tied to **Google Cloud / reCAPTCHA Enterprise** (admin page shows **“View in Cloud Console”**). Crown Hub supports **Enterprise** via `VITE_APP_CHECK_USE_ENTERPRISE=true` in `app/.env` (then rebuild + redeploy). In **Firebase → App Check → Web**, add **reCAPTCHA Enterprise** as a provider if Firebase asks. |
| **Same 403 + Analytics `GetDynamicWebConfig` blocked** | In **Google Cloud → APIs & Services → Library**, enable **Firebase Management API** (and **Firebase Remote Config API**). On your **Browser API key**, add both to **API restrictions** (along with **Firebase App Check API**, **Identity Toolkit**, **Token Service**, **Firebase Installations**). Or temporarily set **Don’t restrict key** to confirm. |

### Turning App Check **off** (restore “before App Check” behavior)

1. In `app/.env`, **remove** the line `VITE_ENABLE_APP_CHECK=true`  
   *(or never add it).* You can leave the reCAPTCHA site key stored for later—it is ignored unless enabled.
2. Optionally set `VITE_DISABLE_APP_CHECK=true` to force-disable even if `VITE_ENABLE_APP_CHECK` slips into CI.

3. **Rebuild** and **deploy Hosting**.

**Emergency while debugging GCP:** Same as removing enable — easiest path is delete `VITE_ENABLE_APP_CHECK=true`, rebuild, deploy.

---

## Quick Checklist

- [ ] Created reCAPTCHA v3 site at recaptcha.google.com
- [ ] Copied the Site Key
- [ ] Added `VITE_ENABLE_APP_CHECK=true` and `VITE_APP_CHECK_RECAPTCHA_SITE_KEY=...` to `app/.env`
- [ ] Registered web app in Firebase App Check with reCAPTCHA v3
- [ ] Restarted `npm run dev` and used the app
- [ ] Saw verified requests in App Check
- [ ] (Later) Switched Firestore from Monitoring to Enforce
