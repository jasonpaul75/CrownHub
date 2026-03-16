# App Check Setup — Step-by-Step (Beginner Friendly)

This guide walks you through turning on App Check for Crown Hub. Do the steps in order.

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
4. Add this line (replace `PASTE_YOUR_KEY_HERE` with the key you copied in Step 1):

   ```
   VITE_APP_CHECK_RECAPTCHA_SITE_KEY=PASTE_YOUR_KEY_HERE
   ```

   Example (your key will be different):

   ```
   VITE_APP_CHECK_RECAPTCHA_SITE_KEY=6LcAbCdEfGhIjKlMnOpQrStUvWxYz1234567
   ```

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

## Step 4: Restart Your Dev Server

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
5. Use the app as normal for a minute — sign in, browse a page or two.
6. Go back to Firebase Console → App Check.
7. After a few minutes you should see **Verified requests** going up (not stuck at 0%).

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

## Troubleshooting

| Problem | What to try |
|--------|-------------|
| No verified requests | Make sure `.env` has the key and you restarted `npm run dev` |
| Build fails / key undefined | The env variable must start with `VITE_` for Vite to expose it |
| reCAPTCHA errors in console | Add `localhost` to your reCAPTCHA site’s domains |
| App stops working after Enforce | Switch back to Monitoring for that service until you see verified traffic |

---

## Quick Checklist

- [ ] Created reCAPTCHA v3 site at recaptcha.google.com
- [ ] Copied the Site Key
- [ ] Added `VITE_APP_CHECK_RECAPTCHA_SITE_KEY=...` to `app/.env`
- [ ] Registered web app in Firebase App Check with reCAPTCHA v3
- [ ] Restarted `npm run dev` and used the app
- [ ] Saw verified requests in App Check
- [ ] (Later) Switched Firestore from Monitoring to Enforce
