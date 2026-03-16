/**
 * FCM push notification registration.
 * Set VITE_FCM_VAPID_KEY in .env (from Firebase Console → Project Settings → Cloud Messaging → Web Push certificates)
 * or pass vapidKey when calling registerForPush.
 */
import { getMessaging, getToken, isSupported } from 'firebase/messaging'
import app, { db } from '../firebase'
import { doc, setDoc } from 'firebase/firestore'

const VAPID_KEY = import.meta.env.VITE_FCM_VAPID_KEY || ''

export async function registerForPush(userId) {
  if (!userId) return
  const supported = await isSupported()
  if (!supported) return
  if (!VAPID_KEY) {
    console.warn('FCM: VITE_FCM_VAPID_KEY not set. Add it to .env from Firebase Console → Cloud Messaging → Web Push certificates.')
    return
  }
  try {
    const messaging = getMessaging(app)
    const token = await getToken(messaging, { vapidKey: VAPID_KEY })
    if (!token) return
    const tokenId = token.slice(-12).replace(/[^a-zA-Z0-9]/g, '') || 'default'
    await setDoc(doc(db, 'users', userId, 'fcmTokens', tokenId), {
      token,
      updatedAt: new Date().toISOString(),
    })
  } catch (e) {
    if (e.code === 'messaging/permission-blocked') return
    console.warn('FCM registration:', e.message)
  }
}
