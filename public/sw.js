// `vite build` replaces both placeholders in dist/sw.js (see `precacheManifest` in vite.config.ts).
const BUILD_ID = '__BUILD_ID__'
const BUILD_ASSETS = [/* __BUILD_ASSETS__ */]

const CACHE_PREFIX = 'coffee-museum-'
const CACHE_NAME = `${CACHE_PREFIX}${BUILD_ID}`
const OPTIONAL_ASSETS = [
  './manifest.webmanifest',
  './icon.svg',
  './images/coffee-museum-hero.webp',
]

// Module scripts send an Origin header that precache requests lack, so a host answering with
// `Vary: Origin` would otherwise miss every precached file.
function matchCache(requestOrUrl) {
  return caches.match(requestOrUrl, { ignoreVary: true })
}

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
      Promise.all([
        // All halls must be available offline, so a missing build file fails the install and the
        // previous version stays in charge.
        cache.addAll(BUILD_ASSETS.map((url) => new Request(url, { cache: 'no-cache' }))),
        ...OPTIONAL_ASSETS.map((url) => cache.add(url).catch(() => undefined)),
      ])
    )
  )
})

// A new version waits until the visitor accepts it, so a running brew is never interrupted.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        // Other apps can share this origin (e.g. *.github.io), so only clear our own caches
        Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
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
        .catch(() => matchCache('./index.html').then((cached) => cached || Response.error()))
    )
    return
  }

  // Hashed Vite assets (/assets/*) are immutable -> cache-first
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      matchCache(event.request).then(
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
      matchCache(event.request).then((cached) => {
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
      .catch(() => matchCache(event.request).then((cached) => cached || Response.error()))
  )
})
