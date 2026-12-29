import { useSyncExternalStore } from 'react'

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000

let updateReady = false
let waitingWorker: ServiceWorker | null = null
let reloadOnTakeover = false
const listeners = new Set<() => void>()

function setUpdateReady(next: boolean) {
  if (updateReady === next) return
  updateReady = next
  listeners.forEach((notify) => notify())
}

/**
 * Register the service worker without ever reloading on its own.
 *
 * Through v7.0 every takeover forced a page reload, which refreshed the very first visit for no
 * reason and could wipe a brew that was mid-countdown when a new version shipped. The new worker
 * now waits until the visitor accepts the update.
 */
export function registerServiceWorker() {
  if (
    !('serviceWorker' in navigator) ||
    !window.location.protocol.startsWith('http') ||
    window.coffeeMuseumDesktop?.isDesktop
  ) {
    return
  }
  const sw = navigator.serviceWorker
  let hadController = Boolean(sw.controller)

  sw.addEventListener('controllerchange', () => {
    if (reloadOnTakeover) {
      window.location.reload()
      return
    }
    // Another tab accepted the update; this one still runs the old build, so offer a reload.
    if (hadController) {
      waitingWorker = null
      setUpdateReady(true)
    }
    hadController = true
  })

  const register = async () => {
    const reg = await sw.register('./sw.js', { updateViaCache: 'none' })
    const offer = (worker: ServiceWorker | null) => {
      if (!worker || !sw.controller) return
      waitingWorker = worker
      setUpdateReady(true)
    }
    offer(reg.waiting)
    reg.addEventListener('updatefound', () => {
      const incoming = reg.installing
      incoming?.addEventListener('statechange', () => {
        if (incoming.state === 'installed') offer(incoming)
      })
    })

    // Installed PWAs can stay open for days without a navigation, so re-check on return.
    let lastCheck = Date.now()
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - lastCheck < UPDATE_CHECK_INTERVAL_MS) return
      lastCheck = Date.now()
      reg.update().catch(() => undefined)
    })
  }

  const start = () => {
    register().catch(() => {
      // Service worker registration is optional in local preview
    })
  }
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
}

export function applyUpdate() {
  if (!waitingWorker || waitingWorker.state === 'activated') {
    window.location.reload()
    return
  }
  reloadOnTakeover = true
  waitingWorker.postMessage({ type: 'SKIP_WAITING' })
}

export function dismissUpdate() {
  setUpdateReady(false)
}

export function useUpdateReady(): boolean {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => updateReady,
    () => false
  )
}
