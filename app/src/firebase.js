import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'
import { getFunctions, httpsCallable } from 'firebase/functions'
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check'

// ⬇️ PASTE YOUR VALUES FROM FIREBASE CONSOLE (Project settings → Your apps → Web app config)
const firebaseConfig = {
  apiKey: "AIzaSyDSAFxTiYlmy_uu-3Q_X7H2afUCrlo_jWE",
  authDomain: "crown-hub-586a9.firebaseapp.com",
  projectId: "crown-hub-586a9",
  storageBucket: "crown-hub-586a9.firebasestorage.app",
  messagingSenderId: "813928490615",
  appId: "1:813928490615:web:4a5710e68b9b7972cc0872",
  measurementId: "G-0NEBYFEYVS",
}

const app = initializeApp(firebaseConfig)

// App Check: protects Firestore, Storage, Auth from abuse. Requires reCAPTCHA v3 site key.
// Get key from Firebase Console → App Check → register web app with reCAPTCHA v3, or create at recaptcha.google.com
const recaptchaSiteKey = import.meta.env.VITE_APP_CHECK_RECAPTCHA_SITE_KEY
if (typeof window !== 'undefined' && recaptchaSiteKey) {
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(recaptchaSiteKey),
    isTokenAutoRefreshEnabled: true,
  })
}

export const auth = getAuth(app)
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})
export const storage = getStorage(app)
export const functions = getFunctions(app)
export { httpsCallable }

// Analytics: only initialized when user has consented (see cookieConsent.js)
let analyticsInstance = null
export function getAnalyticsIfConsented() {
  return analyticsInstance
}

export async function initAnalyticsIfConsented() {
  const { isAnalyticsEnabled } = await import('./lib/cookieConsent')
  if (!isAnalyticsEnabled()) return null
  const { getAnalytics, isSupported } = await import('firebase/analytics')
  const supported = await isSupported()
  if (supported) {
    analyticsInstance = getAnalytics(app)
    return analyticsInstance
  }
  return null
}

export default app
