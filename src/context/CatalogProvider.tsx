import { useMemo, type ReactNode } from 'react'
import type { ExhibitEditorialExtra } from '../data/exhibitExtras'
import type { CoffeeExhibit } from '../types/coffee'
import { getCatalogIndex } from '../utils/catalogIndex'
import { CatalogContext, type CatalogContextValue } from './catalogContext'

interface CatalogProviderProps {
  exhibits: readonly CoffeeExhibit[]
  extras: Record<string, ExhibitEditorialExtra> | null
  children: ReactNode
}

/**
 * Single source of truth for the museum catalog.
 *
 * `App` owns the progressive hydration (core 61 exhibits first, expansion 93 on idle) and feeds
 * the resulting array here; the shared index is memoized per catalog identity.
 */
export function CatalogProvider({ exhibits, extras, children }: CatalogProviderProps) {
  const value = useMemo<CatalogContextValue>(
    () => ({ ...getCatalogIndex(exhibits), extras }),
    [exhibits, extras]
  )
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}
