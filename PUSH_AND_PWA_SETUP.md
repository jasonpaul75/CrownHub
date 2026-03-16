# Crown Hub — Push Notifications & PWA Setup (Detailed)

Step-by-step instructions for someone who has never done this before.

---

## What Gets Deployed? (Important)

When you run `firebase deploy`, Firebase deploys **everything** in one go:

| Component       | What it is                                              |
|----------------|---------------------------------------------------------|
| **Hosting**    | Your web app (the built files from `app/dist`)          |
| **Functions**  | Backend code that sends push, emails, Stripe, etc.      |
| **Firestore** | Security rules (who can read/write what)                |
| **Storage**   | Storage rules                                           |

**You do not need a separate "deploy functions" step.** One `firebase deploy` does it all.

### Push notifications need BOTH:

1. **Hosting** — So users get the web app with FCM token registration (VAPID key baked in at build time).
2. **Functions** — So when something happens (e.g. new notification), a Cloud Function reads the user’s FCM tokens and sends the push.

If you skip the build or deploy, push won’t work. If you deploy only hosting (`firebase deploy --only hosting`), Functions won’t be updated.

---

## If Your Computer Restarted Mid-Setup

Use this checklist to finish the push/PWA setup from scratch:

1. **Check `.env`**
   - Open `C:\Users\jason\CrownHub\app\.env`
   - Make sure it has: `VITE_FCM_VAPID_KEY=your-key-here` (from Firebase Console → Project Settings → Cloud Messaging → Web Push certificates)

2. **Build the app** (so the VAPID key is baked into the bundle)
   ```powershell
   cd C:\Users\jason\CrownHub\app
   npm run build
   ```

3. **Deploy everything** (Hosting + Functions + rules)
   ```powershell
   cd C:\Users\jason\CrownHub
   firebase use crown-hub-586a9
   firebase deploy
   ```

4. **That’s it.** No separate Functions deploy. `firebase deploy` handles it.

---

## Part 1: Push Notifications (FCM)

Push notifications let Crown Hub send alerts to users (e.g., new messages, event updates) even when the app is in the background.

### Step 1.1: Get Your FCM VAPID Key

1. Open your web browser and go to: **https://console.firebase.google.com**
2. Sign in with the Google account that owns the Crown Hub project.
3. Click on your project: **Crown Hub** (or whatever it’s named).
4. In the left sidebar, click the **gear icon** next to “Project Overview” → **Project settings**.
5. In the top tabs, click **Cloud Messaging**.
6. Scroll down to **Web Push certificates**.
7. If you see “Key pair not generated”:
   - Click **Generate key pair**
   - A key will appear (a long string starting with something like `B...`)
8. If a key already exists:
   - Click the **copy** icon to copy it.
9. **Save this key somewhere safe** (e.g., a password manager or secure note). You’ll paste it in the next step.

### Step 1.2: Put the Key in Your Project

1. Open your Crown Hub project folder in your code editor (Cursor, VS Code, etc.).
2. Go into the `app` folder.
3. Look for a file named `.env`:
   - **If it exists:** Open it.
   - **If it doesn’t exist:** Create a new file named `.env` (exactly, with the dot at the start).
4. Add or edit this line (replace the part after `=` with your actual key):

   ```
   VITE_FCM_VAPID_KEY=PASTE_YOUR_KEY_HERE
   ```

   **Important:** No quotes, no spaces around `=`. Example:

   ```
   VITE_FCM_VAPID_KEY=BAbc123xyz_your_actual_key_here
   ```

5. Save the file.

### Step 1.3: Rebuild and Deploy

The key is only used at **build time**. Changes to `.env` don’t apply to an already-built app.

1. Open a terminal (PowerShell or Command Prompt).
2. Go to the Crown Hub folder:

   ```powershell
   cd C:\Users\jason\CrownHub
   ```

3. Build the app:

   ```powershell
   cd app
   npm run build
   ```

4. Deploy to Firebase (from the project root):

   ```powershell
   cd ..
   firebase use crown-hub-586a9
   firebase deploy
   ```

5. After deploy, users who visit the live site and are signed in will be prompted for notification permission. Push will work once they allow it.

### Step 1.4: Verify Push Is Working

1. Visit your live site (e.g., `https://crown-hub-586a9.web.app`).
2. Sign in as a user.
3. Open the browser console (F12 → Console tab).
4. If the key is wrong or missing, you may see:  
   `FCM: VITE_FCM_VAPID_KEY not set`
5. If everything is correct, you shouldn’t see that warning, and the browser may ask: “Allow notifications?”

---

## Part 2: PWA (Progressive Web App) — “Add to Home Screen”

A PWA can be installed on phones and tablets like an app from the store, without publishing to Google Play or the App Store.

### Step 2.1: Make Sure Icons Exist

The app needs `icon-192.png` and `icon-512.png` in the `app/public` folder.

1. Open `C:\Users\jason\CrownHub\app\public`
2. Check that these files exist:
   - `icon-192.png`
   - `icon-512.png`

**If they’re missing**, run this in a terminal:

```powershell
cd C:\Users\jason\CrownHub\app
npm run generate-icons
```

This creates Crown Hub–branded icons.

### Step 2.2: Deploy So You Can Test on a Phone

PWAs are usually tested on real devices. You need the app hosted (e.g., on Firebase).

1. From the project root:

   ```powershell
   cd C:\Users\jason\CrownHub
   cd app
   npm run build
   cd ..
   firebase deploy
   ```

2. Your site should be live at something like: `https://crown-hub-586a9.web.app`

### Step 2.3: Test “Add to Home Screen” on Android

1. On your Android phone, open **Chrome**.
2. Go to your live site URL (e.g., `https://crown-hub-586a9.web.app`).
3. You may see a banner at the bottom: **Install Crown Hub — Add to home screen for quick access**.
4. Tap **Install**.
5. If you don’t see the banner:
   - Tap the **three dots** (⋮) in the top right of Chrome.
   - Tap **Add to Home screen** or **Install app**.
6. Confirm and add.
7. You should see a Crown Hub icon on your home screen. Open it — it should open full screen, like an app.

### Step 2.4: Test “Add to Home Screen” on iPhone/iPad

1. On your iPhone or iPad, open **Safari** (Chrome on iOS doesn’t support “Add to Home Screen” the same way).
2. Go to your live site URL.
3. Tap the **Share** button (square with arrow pointing up).
4. Scroll down and tap **Add to Home Screen**.
5. Edit the name if you want, then tap **Add**.
6. You should see a Crown Hub icon on your home screen. Open it — it should open full screen.

### Step 2.5: What the Install Banner Does

- On supported browsers (e.g., Chrome on desktop/Android), the app may show a banner: **Install Crown Hub**.
- If you tap **Not now**, it won’t show again for a while (saved in the browser).
- To see the banner again after dismissing: clear the site’s data or use a private/incognito window.

---

## Part 3: Native Apps (Android/iOS via Capacitor) — Optional

Capacitor wraps the web app so you can publish to Google Play and the App Store. This is optional and more involved.

### Step 3.1: Sync the Web Build to Native Projects

1. Open a terminal.
2. Run:

   ```powershell
   cd C:\Users\jason\CrownHub\app
   npm run cap:sync
   ```

   This builds the web app and copies it into the `android` and `ios` folders.

### Step 3.2: Open in Android Studio (Android Only)

1. Run:

   ```powershell
   npm run cap:android
   ```

2. Android Studio should open with the project.
3. Connect a phone or start an emulator, then run the app (green play button).
4. For Play Store release, you’ll need:
   - A signing key.
   - A Google Play Developer account ($25 one-time).
   - App listing, screenshots, privacy policy, etc.

### Step 3.3: Open in Xcode (iOS Only, Mac Required)

1. Run:

   ```powershell
   npm run cap:ios
   ```

2. Xcode opens. Run on a simulator or a connected iPhone.
3. For App Store release, you’ll need:
   - An Apple Developer account ($99/year).
   - Certificates, provisioning profiles, and an App Store listing.

---

## Troubleshooting

| Problem | What to try |
|--------|-------------|
| `VITE_FCM_VAPID_KEY not set` in console | Add the key to `app/.env`, run `npm run build` again, then deploy. |
| No push permission prompt | Check the console for FCM errors. Ensure the site is served over HTTPS. |
| Icons look broken or missing | Run `npm run generate-icons` in the `app` folder, then rebuild and deploy. |
| Install banner never appears | Some browsers only show it after a few visits or when certain criteria are met. Use the browser’s “Add to Home screen” / “Install app” menu instead. |
| Build fails | Run `npm install` in the `app` folder first. |

---

## Quick Reference

| Task | Command |
|------|---------|
| Add FCM key | Edit `app/.env`, add `VITE_FCM_VAPID_KEY=...` |
| Build app | `cd app` then `npm run build` |
| Deploy to Firebase | `firebase deploy` |
| Regenerate icons | `cd app` then `npm run generate-icons` |
| Sync to native (Android/iOS) | `cd app` then `npm run cap:sync` |
| Open Android Studio | `cd app` then `npm run cap:android` |
| Open Xcode | `cd app` then `npm run cap:ios` |
