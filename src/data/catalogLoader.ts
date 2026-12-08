import type { CoffeeExhibit } from '../types/coffee'
import { CORE_COFFEE_EXHIBITS, TOTAL_CATALOG_COUNT } from './coffeesCore'
import type { ExhibitEditorialExtra } from './exhibitExtras'

export { CORE_COFFEE_EXHIBITS, TOTAL_CATALOG_COUNT }

let fullCatalogCache: CoffeeExhibit[] | null = null
let fullCatalogPromise: Promise<CoffeeExhibit[]> | null = null

let extrasCache: Record<string, ExhibitEditorialExtra> | null = null
let extrasPromise: Promise<Record<string, ExhibitEditorialExtra>> | null = null

/**
 * Progressively loads the 90 expansion exhibits on demand (or during browser idle time)
 * so the initial entry bundle only parses the 60 flagship core exhibits.
 */
export function loadFullCoffeeCatalog(): Promise<CoffeeExhibit[]> {
  if (fullCatalogCache) return Promise.resolve(fullCatalogCache)
  if (!fullCatalogPromise) {
    fullCatalogPromise = import('./coffeesExpansion').then((mod) => {
      fullCatalogCache = [...CORE_COFFEE_EXHIBITS, ...mod.EXPANSION_COFFEE_EXHIBITS]
      return fullCatalogCache
    })
  }
  return fullCatalogPromise
}

export function getCachedFullCatalog(): CoffeeExhibit[] {
  return fullCatalogCache ?? CORE_COFFEE_EXHIBITS
}

/**
 * Loads editorial extras (pairings, tasting windows, blind-box fortunes) asynchronously
 * so the initial home screen does not pull coffeesExpansion via exhibitExtras.ts.
 */
export function loadExhibitExtras(): Promise<Record<string, ExhibitEditorialExtra>> {
  if (extrasCache) return Promise.resolve(extrasCache)
  if (!extrasPromise) {
    extrasPromise = import('./exhibitExtras').then((mod) => {
      extrasCache = mod.EXHIBIT_EXTRAS
      return extrasCache
    })
  }
  return extrasPromise
}

export function getDailyFeaturedIndex(total: number): number {
  const now = new Date()
  const start = new Date(now.getFullYear(), 0, 0)
  const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86_400_000)
  return total > 0 ? dayOfYear % total : 0
}
