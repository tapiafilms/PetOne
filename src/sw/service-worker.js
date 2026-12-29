import { cleanupOutdatedCaches, precacheAndRoute, matchPrecache } from 'workbox-precaching'

// Activar inmediatamente nuevas versiones del Service Worker sin esperar a cerrar pestañas
self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

// Limpiar cachés de builds anteriores y precachear los assets actuales
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST || [])

// Fallback SPA offline para rutas internas (excluye /api/)
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  event.respondWith(
    fetch(event.request).catch(async () => {
      const cached = await matchPrecache('/index.html')
      return cached || Response.error()
    })
  )
})

// 1. Escuchar notificaciones Push en background
self.addEventListener('push', (event) => {
  if (!event.data) return

  try {
    const data = event.data.json()
    
    const options = {
      body: data.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      vibrate: [200, 100, 200],
      data: {
        url: data.url || '/'
      },
      tag: 'petone-notification',
      requireInteraction: true
    }

    event.waitUntil(
      self.registration.showNotification(data.title, options)
    )
  } catch (err) {
    console.error('Error handling push event:', err)
    
    // Fallback si el payload no es JSON
    const text = event.data.text()
    event.waitUntil(
      self.registration.showNotification('PetOne', {
        body: text,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png'
      })
    )
  }
})

// 2. Manejar clic en la notificación (abrir PWA)
self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  const urlToOpen = event.notification.data?.url || '/'

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // Si ya hay una ventana abierta, enfocarla y navegar
      const targetPath = new URL(urlToOpen, self.location.origin).pathname
      for (let client of windowClients) {
        if (client.url.includes(targetPath) && 'focus' in client) {
          return client.focus().then(() => client.navigate(urlToOpen))
        }
      }
      // Si no, abrir una ventana nueva
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen)
      }
    })
  )
})
