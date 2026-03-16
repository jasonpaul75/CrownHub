# Crown Hub — Mobile App Setup

This guide covers PWA installation and native app (Android/iOS) publishing via Capacitor.

---

## PWA (Progressive Web App)

The app is installable as a PWA on Android and iOS via "Add to Home Screen" in the browser.

**Icons:** `icon-192.png` and `icon-512.png` in `public/`. Run `npm run generate-icons` to regenerate. Also `apple-touch-icon` in `index.html`.

**Install banner:** A subtle "Install Crown Hub" banner appears when the browser supports it (Chrome, Edge). Users can dismiss; state is stored in `localStorage`.

**Validation checklist:**
- [ ] `icon-192.png` and `icon-512.png` exist in `public/`
- [ ] Deploy to Firebase Hosting and open on mobile Chrome
- [ ] "Add to Home Screen" or install prompt appears
- [ ] Installed app opens in standalone (no browser chrome)
- [ ] Push notifications work (requires `VITE_FCM_VAPID_KEY` in `.env`)

**Testing:** Deploy to Firebase Hosting, then on a mobile device:
1. Open the site in Chrome (Android) or Safari (iOS)
2. Use "Add to Home Screen" or the install prompt

---

## Native Apps (Capacitor)

Capacitor wraps the web app in native Android and iOS shells for distribution via app stores.

### Quick start

```bash
cd app
npm run cap:sync      # Build + copy web assets to native projects
npm run cap:android   # Open Android Studio
npm run cap:ios       # Open Xcode (macOS only)
```

### Before publishing

1. **App icons:** Replace default icons in:
   - Android: `android/app/src/main/res/mipmap-*`
   - iOS: `ios/App/App/Assets.xcassets/AppIcon.appiconset`
   - Use `public/icon-512.png` as the source (resize to required sizes).

2. **Splash screen:** Configure in `capacitor.config.json` or replace defaults in the native projects.

3. **Android:**
   - Signing key: create a keystore for release builds
   - Play Console: create app listing, add screenshots, privacy policy URL
   - Bundle ID: `com.crownhub.app` (change in `android/app/build.gradle` if needed)

4. **iOS:** (requires macOS + Xcode)
   - Apple Developer Program: $99/year
   - Bundle ID: `com.crownhub.app`
   - App Store Connect: create app, add metadata, screenshots
   - Provisioning profiles and certificates

### Development workflow

```bash
# 1. Make changes to the web app
npm run dev

# 2. Build and sync to native projects
npm run cap:sync

# 3. Run on device/emulator from Android Studio or Xcode
```

### Live reload (optional)

In `capacitor.config.json`, add:

```json
{
  "server": {
    "url": "http://YOUR_LOCAL_IP:5173",
    "cleartext": true
  }
}
```

Run `npm run dev`, then sync. The app will load from the Vite dev server. Remove the `server` block for production.

### Firebase Auth & Stripe

- **Firebase Auth:** Add your app's bundle ID / package name in Firebase Console for native apps.
- **Stripe:** Redirect URLs may need app-specific schemes; test checkout flows in the native app.

### Resources

- [Capacitor docs](https://capacitorjs.com/docs)
- [Android app signing](https://developer.android.com/studio/publish/app-signing)
- [iOS App Store submission](https://developer.apple.com/app-store/submitting/)
