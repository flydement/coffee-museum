import { useCallback, useEffect, useState } from 'react'

type Updater<T> = T | ((prev: T) => T)

export interface PersistedStateOptions<T> {
  /** Defaults to `JSON.stringify`. */
  serialize?: (value: T) => string
  /** Defaults to `JSON.parse` with a fallback to `defaultValue` on missing/corrupt data. */
  deserialize?: (raw: string | null) => T
  /** Mirror changes written by other open tabs via the `storage` event. */
  syncAcrossTabs?: boolean
}

function readPersisted<T>(
  key: string,
  defaultValue: T,
  deserialize?: (raw: string | null) => T
): T {
  if (typeof window === 'undefined') return defaultValue
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(key)
  } catch {
    return defaultValue
  }
  if (!deserialize) {
    if (raw === null) return defaultValue
    try {
      return JSON.parse(raw) as T
    } catch {
      return defaultValue
    }
  }
  try {
    return deserialize(raw)
  } catch {
    return defaultValue
  }
}

/**
 * State persisted in `localStorage`, tolerant of private-mode and quota errors.
 *
 * Replaces the hand-rolled `loadX()` + `useEffect(() => setItem(...))` pairs that used to live in
 * `App`, and keeps the legacy raw-string encodings readable by passing `serialize`/`deserialize`.
 */
export function usePersistedState<T>(
  key: string,
  defaultValue: T,
  options: PersistedStateOptions<T> = {}
): [T, (next: Updater<T>) => void] {
  const { serialize, deserialize, syncAcrossTabs = false } = options
  const [value, setValue] = useState<T>(() => readPersisted(key, defaultValue, deserialize))

  const setPersisted = useCallback(
    (next: Updater<T>) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
        try {
          window.localStorage.setItem(key, (serialize ?? JSON.stringify)(resolved))
        } catch {
          // Ignore storage quota / private-mode errors
        }
        return resolved
      })
    },
    [key, serialize]
  )

  useEffect(() => {
    if (!syncAcrossTabs) return
    const onStorage = (e: StorageEvent) => {
      if (e.storageArea !== window.localStorage || e.key !== key) return
      setValue(readPersisted(key, defaultValue, deserialize))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [defaultValue, deserialize, key, syncAcrossTabs])

  return [value, setPersisted]
}

export const rawStringCodec = {
  serialize: (value: string) => value,
  deserialize: (raw: string | null) => raw ?? '',
}

export const rawNumberCodec = {
  serialize: (value: number) => String(value),
  deserialize: (raw: string | null) => {
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : 0
  },
}

export const rawBooleanCodec = {
  serialize: (value: boolean) => String(value),
  deserialize: (raw: string | null) => raw === 'true',
}
