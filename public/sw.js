const CACHE_NAME = 'coffee-museum-v6.8'
const PRECACHE_ASSETS = [
  './manifest.webmanifest',
  './icon.svg',
  './images/coffee-museum-hero.jpg',
]

function cachePutSafe(event, requestOrUrl, response) {
  if (!response || response.status !== 200) return
  const copy = response.clone()
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.put(requestOrUrl, copy))
      .catch(() => undefined)
  )
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        PRECACHE_ASSETS.map((url) =>
          fetch(url, { cache: 'reload' })
            .then((res) => {
              if (res.ok) return cache.put(url, res)
            })
            .catch(() => undefined)
        )
      )
    )
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin) return

  // Always bypass browser HTTP disk cache for HTML navigation so new GitHub Pages deploys appear immediately
  if (
    event.request.mode === 'navigate' ||
    event.request.destination === 'document' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html')
  ) {
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' })
        .then((response) => {
          cachePutSafe(event, './index.html', response)
          return response
        })
        .catch(() => caches.match('./index.html').then((cached) => cached || Response.error()))
    )
    return
  }

  // Hashed Vite assets (/assets/*) are immutable -> cache-first
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.match(event.request).then(
        (cached) =>
          cached ||
          fetch(event.request).then((response) => {
            cachePutSafe(event, event.request, response)
            return response
          })
      )
    )
    return
  }

  // Exhibition & hero images (/images/*) -> stale-while-revalidate for instant repeat/offline paint
  if (url.pathname.includes('/images/')) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const networkFetch = fetch(event.request)
          .then((response) => {
            cachePutSafe(event, event.request, response)
            return response
          })
          .catch(() => cached || Response.error())

        if (cached) {
          event.waitUntil(networkFetch)
          return cached
        }
        return networkFetch
      })
    )
    return
  }

  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((response) => {
        cachePutSafe(event, event.request, response)
        return response
      })
      .catch(() => caches.match(event.request).then((cached) => cached || Response.error()))
  )
})
