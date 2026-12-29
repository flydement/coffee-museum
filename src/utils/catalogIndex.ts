import type { CoffeeExhibit, DrinkCategory } from '../types/coffee'
import {
  EQUIPMENT_FILTER_GROUPS,
  getEquipmentGroupForMethod,
  type EquipmentFilterGroup,
  type EquipmentFilterId,
} from './equipment'

/**
 * A single pre-lowercased search entry shared by every hall.
 *
 * Before v7.0 each hall (Gallery / QuickFinder / Archive) built its own ad-hoc index from a
 * statically imported full catalog, which duplicated one string per exhibit in every hall and forced the
 * expansion data chunk to load eagerly. One memoized index per catalog array keeps memory flat
 * and lets every hall read from the single hydrated catalog provided by `CatalogContext`.
 */
export interface IndexedExhibit {
  coffee: CoffeeExhibit
  equipGroup: EquipmentFilterGroup
  name: string
  en: string
  no: string
  origin: string
  method: string
  roast: string
  process: string
  difficulty: string
  temperature: string
  notes: string
  /** Superset haystack: every field the quick finder scores against plus gallery search text. */
  haystack: string
}

export interface CatalogIndex {
  exhibits: readonly CoffeeExhibit[]
  byId: Map<string, CoffeeExhibit>
  indexed: IndexedExhibit[]
  categoryCounts: Record<'全部' | DrinkCategory, number>
  equipmentCounts: Record<EquipmentFilterId, number>
  grouped: { label: DrinkCategory; items: CoffeeExhibit[] }[]
}

/** First exhibit number of the latest acquisition round (v7.2). */
const NEWEST_ROUND_FROM = 155

export function isNewArrival(coffee: Pick<CoffeeExhibit, 'exhibitNo'>): boolean {
  return Number(coffee.exhibitNo.slice(4)) >= NEWEST_ROUND_FROM
}

export function countNewArrivals(totalExhibits: number): number {
  return Math.max(0, totalExhibits - NEWEST_ROUND_FROM + 1)
}

const DRINK_CATEGORIES: readonly DrinkCategory[] = [
  '手冲黑咖',
  '意式奶咖',
  '冰爽特调',
  '复古器具',
]

const indexCache = new WeakMap<readonly CoffeeExhibit[], CatalogIndex>()

function buildCatalogIndex(exhibits: readonly CoffeeExhibit[]): CatalogIndex {
  const byId = new Map<string, CoffeeExhibit>()
  const categoryCounts: Record<'全部' | DrinkCategory, number> = {
    全部: exhibits.length,
    手冲黑咖: 0,
    意式奶咖: 0,
    冰爽特调: 0,
    复古器具: 0,
  }
  const equipmentCounts = { all: exhibits.length } as Record<EquipmentFilterId, number>
  for (const group of EQUIPMENT_FILTER_GROUPS) {
    equipmentCounts[group.id] = 0
  }
  const grouped = DRINK_CATEGORIES.map((label) => ({ label, items: [] as CoffeeExhibit[] }))

  const indexed = exhibits.map((coffee) => {
    byId.set(coffee.id, coffee)
    categoryCounts[coffee.category] += 1
    equipmentCounts[getEquipmentGroupForMethod(coffee.method).id] += 1

    const equipGroup = getEquipmentGroupForMethod(coffee.method)
    const name = coffee.name.toLowerCase()
    const en = coffee.englishName.toLowerCase()
    const no = coffee.exhibitNo.toLowerCase()
    const origin = coffee.origin.toLowerCase()
    const method = `${coffee.methodLabel} ${equipGroup.label} ${equipGroup.keywords.join(' ')}`.toLowerCase()
    const category = coffee.category.toLowerCase()
    const roast = coffee.roast.toLowerCase()
    const process = coffee.process.toLowerCase()
    const difficulty = coffee.recipe.difficulty.toLowerCase()
    const temperature = coffee.temperature.toLowerCase()
    const notes = coffee.flavorNotes.join(' ').toLowerCase()
    const subtitle = coffee.subtitle.toLowerCase()
    const haystack = `${name} ${en} ${no} ${origin} ${method} ${category} ${roast} ${process} ${difficulty} ${temperature} ${notes} ${subtitle}`

    const bucket = grouped.find((group) => group.label === coffee.category)
    if (bucket) bucket.items.push(coffee)

    return {
      coffee,
      equipGroup,
      name,
      en,
      no,
      origin,
      method,
      roast,
      process,
      difficulty,
      temperature,
      notes,
      haystack,
    }
  })

  return { exhibits, byId, indexed, categoryCounts, equipmentCounts, grouped }
}

/**
 * Memoized per catalog array identity, so hydrating the expansion chunk rebuilds the index once
 * and every hall shares the result.
 */
export function getCatalogIndex(exhibits: readonly CoffeeExhibit[]): CatalogIndex {
  const cached = indexCache.get(exhibits)
  if (cached) return cached
  const built = buildCatalogIndex(exhibits)
  indexCache.set(exhibits, built)
  return built
}

export function getExhibitById(
  exhibits: readonly CoffeeExhibit[],
  id: string
): CoffeeExhibit | undefined {
  return getCatalogIndex(exhibits).byId.get(id)
}
