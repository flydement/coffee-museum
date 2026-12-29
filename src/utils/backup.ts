import type { CoffeeBean, CoffeeExhibit, SavedBrewRecord } from '../types/coffee'
import { sanitizeImportedRecord } from './archive'
import { sanitizeBean } from './cellar'
import { sanitizeTunings, type RecipeTunings } from './dialIn'
import { sanitizeGear, type MyGear } from './equipment'

const BACKUP_FORMAT = 'coffee-museum-backup'

export interface MuseumBackup {
  records: SavedBrewRecord[]
  beans: CoffeeBean[]
  wishlist: string[]
  tunings: RecipeTunings
  gear: MyGear
  bestQuizScore: number
  bestBlindStreak: number
}

export function serializeBackup(data: MuseumBackup, exportedAt: Date = new Date()): string {
  return JSON.stringify(
    { format: BACKUP_FORMAT, version: 2, exportedAt: exportedAt.toISOString(), ...data },
    null,
    2
  )
}

function uniqueBy<T>(items: T[], getId: (item: T) => string): T[] {
  return [...new Map(items.map((item) => [getId(item), item])).values()]
}

/**
 * Parse a backup file. Reads both the v2 envelope and the plain record array that v7.0 and earlier
 * exported. Returns `null` when the content is not a museum backup; throws only on invalid JSON.
 */
export function parseBackup(
  text: string,
  exhibits: readonly CoffeeExhibit[]
): MuseumBackup | null {
  const parsed: unknown = JSON.parse(text)
  const source: Record<string, unknown> | null = Array.isArray(parsed)
    ? { records: parsed }
    : parsed && typeof parsed === 'object' && 'format' in parsed && parsed.format === BACKUP_FORMAT
      ? (parsed as Record<string, unknown>)
      : null
  if (!source) return null

  const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
  const count = (value: unknown, max: number) =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.min(max, Math.max(0, Math.floor(value)))
      : 0
  const knownIds = new Set(exhibits.map((c) => c.id))

  return {
    records: uniqueBy(
      list(source.records)
        .map((item) => sanitizeImportedRecord(item, exhibits))
        .filter((item): item is SavedBrewRecord => item !== null),
      (r) => r.recordId
    ),
    beans: uniqueBy(
      list(source.beans)
        .map(sanitizeBean)
        .filter((item): item is CoffeeBean => item !== null),
      (b) => b.id
    ),
    wishlist: [
      ...new Set(
        list(source.wishlist).filter(
          (id): id is string => typeof id === 'string' && knownIds.has(id)
        )
      ),
    ],
    tunings: Object.fromEntries(
      Object.entries(sanitizeTunings(source.tunings)).filter(([id]) => knownIds.has(id))
    ),
    gear: sanitizeGear(source.gear),
    bestQuizScore: count(source.bestQuizScore, 5),
    bestBlindStreak: count(source.bestBlindStreak, 9999),
  }
}
