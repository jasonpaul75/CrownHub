import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'
import { getFunctions, httpsCallable } from 'firebase/functions'
import { initializeAppCheck, ReCaptchaV3Provider, ReCaptchaEnterpriseProvider } from 'firebase/app-check'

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

// App Check — optional layer on top of Auth/Firestore. If misconfigured it breaks sign-in/load even when
// Firebase Console is only on “Monitoring”: the client still asks Google for attestations first.
//
// Defaults: OFF (same behavior as builds before App Check). Turn on ONLY when GCP + keys are verified:
//   VITE_ENABLE_APP_CHECK=true
//   VITE_APP_CHECK_RECAPTCHA_SITE_KEY=...
// See APP_CHECK_SETUP.md. Overrides: VITE_DISABLE_APP_CHECK=true, VITE_APP_CHECK_USE_ENTERPRISE=true.

const recaptchaSiteKey = (import.meta.env.VITE_APP_CHECK_RECAPTCHA_SITE_KEY || '').trim()
const disableAppCheck = import.meta.env.VITE_DISABLE_APP_CHECK === 'true'
const enableAppCheck = import.meta.env.VITE_ENABLE_APP_CHECK === 'true'
const useEnterpriseRecaptcha = import.meta.env.VITE_APP_CHECK_USE_ENTERPRISE === 'true'

if (typeof window !== 'undefined') {
  if (disableAppCheck) {
    console.warn('[App Check] Disabled via VITE_DISABLE_APP_CHECK.')
  } else if (enableAppCheck && recaptchaSiteKey.length > 10) {
    try {
      const provider = useEnterpriseRecaptcha
        ? new ReCaptchaEnterpriseProvider(recaptchaSiteKey)
        : new ReCaptchaV3Provider(recaptchaSiteKey)

      initializeAppCheck(app, {
        provider,
        isTokenAutoRefreshEnabled: true,
      })
      if (import.meta.env.DEV) {
        console.info(
          `[App Check] Initialized (${useEnterpriseRecaptcha ? 'reCAPTCHA Enterprise' : 'reCAPTCHA v3'}).`,
        )
      }
    } catch (err) {
      console.error('[App Check] Initialization failed:', err.message)
    }
  } else if (import.meta.env.DEV) {
    if (enableAppCheck && recaptchaSiteKey.length <= 10) {
      console.warn('[App Check] VITE_ENABLE_APP_CHECK is true but VITE_APP_CHECK_RECAPTCHA_SITE_KEY is missing.')
    }
    if (!enableAppCheck && recaptchaSiteKey.length > 10) {
      console.warn(
        '[App Check] Site key present but App Check not enabled — set VITE_ENABLE_APP_CHECK=true when ready.',
      )
    }
  }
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
