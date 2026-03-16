// Service worker for Firebase Cloud Messaging - must stay at root for getToken() to find it
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js')
firebase.initializeApp({
  apiKey: 'AIzaSyDSAFxTiYlmy_uu-3Q_X7H2afUCrlo_jWE',
  authDomain: 'crown-hub-586a9.firebaseapp.com',
  projectId: 'crown-hub-586a9',
  storageBucket: 'crown-hub-586a9.firebasestorage.app',
  messagingSenderId: '813928490615',
  appId: '1:813928490615:web:4a5710e68b9b7972cc0872',
})
const messaging = firebase.messaging()
messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || payload.data?.title || 'Crown Hub'
  const body = payload.notification?.body || payload.data?.body || 'You have a new notification'
  const options = {
    body,
    icon: '/icon-192.png',
    tag: payload.data?.tag || 'crown-hub',
    data: payload.data || {},
  }
  return self.registration.showNotification(title, options)
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const data = event.notification.data || {}
  const url = data.url || '/user/notifications'
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
    for (const client of clientList) {
      if (client.url && 'focus' in client) {
        client.navigate(url)
        return client.focus()
      }
    }
    if (clients.openWindow) return clients.openWindow(url)
  }))
})
