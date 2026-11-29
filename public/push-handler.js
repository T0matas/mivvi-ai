// Loaded by the app's service worker (vite-plugin-pwa → importScripts).
// Shows the daily reminders sent through Firebase Cloud Messaging, and opens
// the app when one is tapped.

self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { notification: { body: event.data && event.data.text() } } }
  const n = data.notification || data.data || {}
  const title = n.title || 'Mivvi'
  event.waitUntil(self.registration.showNotification(title, {
    body: n.body || 'Bora aprender um bocadinho hoje?',
    icon: '/pwa-192.png',
    badge: '/pwa-192.png',
    tag: 'mivvi-reminder',
    data: { url: (data.data && data.data.url) || n.click_action || '/dashboard' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/dashboard'
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
    for (const w of wins) { if ('focus' in w) { w.navigate(url); return w.focus() } }
    return self.clients.openWindow(url)
  }))
})
