import { createContext, useContext } from 'react'
import { CORE_COFFEE_EXHIBITS } from '../data/coffeesCore'
import type { ExhibitEditorialExtra } from '../data/exhibitExtras'
import { getCatalogIndex, type CatalogIndex } from '../utils/catalogIndex'

export interface CatalogContextValue extends CatalogIndex {
  /**
   * Editorial extras (pairings / tasting windows / blind-box fortunes). `null` until the
   * expansion chunk has hydrated, because `exhibitExtras.ts` re-exports from `coffeesExpansion`.
   */
  extras: Record<string, ExhibitEditorialExtra> | null
}

export const CatalogContext = createContext<CatalogContextValue | null>(null)

const FALLBACK_VALUE: CatalogContextValue = {
  ...getCatalogIndex(CORE_COFFEE_EXHIBITS),
  extras: null,
}

/**
 * Read the single hydrated museum catalog.
 *
 * Halls call this instead of statically importing `data/coffees`, so no lazy chunk drags the
 * 180KB expansion bundle into the first paint. Falls back to the core exhibits when rendered
 * outside a provider (e.g. in isolated component tests).
 */
export function useCatalog(): CatalogContextValue {
  return useContext(CatalogContext) ?? FALLBACK_VALUE
}
