import type { BrewMethod, CoffeeBean, CoffeeExhibit, SavedBrewRecord } from '../types/coffee'
import {
  BEAN_CAFFEINE_OPTIONS,
  BREW_CALC_PRESETS,
  type BeanCaffeineTypeId,
  type BrewCalcStyleId,
} from './calculator'
import { addDays, daysBetween, toDateKey } from './localDate'

/** Commonly cited daily reference for healthy adults (EFSA / FDA). */
export const DAILY_CAFFEINE_REFERENCE_MG = 400
/** Average adult half-life; individuals range from roughly 3 to 7 hours. */
export const CAFFEINE_HALF_LIFE_HOURS = 5
const BEDTIME_HOUR = 23
const HOUR_MS = 3_600_000

const METHOD_CALC_STYLE: Record<BrewMethod, BrewCalcStyleId> = {
  v60: 'pourover',
  chemex: 'pourover',
  espresso: 'espresso',
  milk: 'milk-coffee',
  dirty: 'milk-coffee',
  coldbrew: 'coldbrew',
  moka: 'moka-phin',
  iced: 'iced-pourover',
  frenchpress: 'immersion',
  aeropress: 'aeropress',
  syphon: 'immersion',
  turkish: 'moka-phin',
  phin: 'moka-phin',
  clever: 'immersion',
  mug: 'mug-steep',
  nel: 'pourover',
  icedrip: 'coldbrew',
  claypot: 'moka-phin',
}

function inferCaffeineType(coffee: CoffeeExhibit | undefined): BeanCaffeineTypeId {
  if (!coffee) return 'arabica'
  const text = `${coffee.name} ${coffee.englishName} ${coffee.origin} ${coffee.process}`
  if (/低因|decaf/i.test(text)) return 'decaf'
  if (/罗布斯塔|robusta/i.test(text)) return 'robusta-blend'
  return 'arabica'
}

/** Estimated caffeine of the whole brew. The linked bean, when known, beats the exhibit's own. */
export function estimateRecordCaffeineMg(
  record: SavedBrewRecord,
  coffee: CoffeeExhibit | undefined,
  bean?: CoffeeBean
): number {
  if (!Number.isFinite(record.doseGrams) || record.doseGrams <= 0) return 0
  const styleId = coffee ? METHOD_CALC_STYLE[coffee.method] : 'pourover'
  const mgPerGram = BREW_CALC_PRESETS.find((p) => p.id === styleId)?.mgPerGramArabica ?? 9
  const type = bean?.caffeineType ?? inferCaffeineType(coffee)
  const multiplier = BEAN_CAFFEINE_OPTIONS.find((o) => o.id === type)?.multiplier ?? 1
  return Math.round(record.doseGrams * mgPerGram * multiplier)
}

export interface JournalDay {
  key: string
  date: Date
  cups: number
  caffeineMg: number
  isFuture: boolean
}

export interface BrewJournal {
  /** Oldest week first; every week runs Monday to Sunday. */
  weeks: JournalDay[][]
  todayMg: number
  todayCups: number
  residualNowMg: number
  /** Estimated residual at tonight's 23:00, or `null` once that has passed. */
  residualBedtimeMg: number | null
  currentStreak: number
  longestStreak: number
  activeDays: number
}

export function buildBrewJournal(
  records: readonly SavedBrewRecord[],
  byId: ReadonlyMap<string, CoffeeExhibit>,
  beans: readonly CoffeeBean[],
  now: Date,
  weekCount = 16
): BrewJournal {
  const beanById = new Map(beans.map((b) => [b.id, b]))
  const perDay = new Map<string, { cups: number; caffeineMg: number; date: Date }>()
  const nowMs = now.getTime()
  const bedtimeMs = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    BEDTIME_HOUR
  ).getTime()
  let residualNow = 0
  let residualBedtime = 0

  for (const rec of records) {
    const brewedAt = new Date(rec.brewedAt)
    const brewedMs = brewedAt.getTime()
    if (Number.isNaN(brewedMs) || brewedMs > nowMs) continue
    const mg = estimateRecordCaffeineMg(
      rec,
      byId.get(rec.coffeeId),
      rec.beanId ? beanById.get(rec.beanId) : undefined
    )
    const key = toDateKey(brewedAt)
    const day = perDay.get(key) ?? { cups: 0, caffeineMg: 0, date: brewedAt }
    day.cups += 1
    day.caffeineMg += mg
    perDay.set(key, day)
    const decayTo = (atMs: number) =>
      mg * 0.5 ** ((atMs - brewedMs) / HOUR_MS / CAFFEINE_HALF_LIFE_HOURS)
    residualNow += decayTo(nowMs)
    residualBedtime += decayTo(bedtimeMs)
  }

  const activeDates = [...perDay.values()]
    .map((d) => d.date)
    .sort((a, b) => a.getTime() - b.getTime())
  let longestStreak = 0
  let run = 0
  activeDates.forEach((date, i) => {
    run = i > 0 && daysBetween(activeDates[i - 1], date) === 1 ? run + 1 : 1
    longestStreak = Math.max(longestStreak, run)
  })
  // `run` is now the streak ending on the last active day; it survives until a full day is missed.
  const lastActive = activeDates.at(-1)
  const currentStreak = lastActive && daysBetween(lastActive, now) <= 1 ? run : 0

  const mondayOffset = (now.getDay() + 6) % 7
  const firstDay = addDays(now, -mondayOffset - (weekCount - 1) * 7)
  const todayKey = toDateKey(now)
  const weeks = Array.from({ length: weekCount }, (_, w) =>
    Array.from({ length: 7 }, (_, d): JournalDay => {
      const date = addDays(firstDay, w * 7 + d)
      const key = toDateKey(date)
      const day = perDay.get(key)
      return {
        key,
        date,
        cups: day?.cups ?? 0,
        caffeineMg: day?.caffeineMg ?? 0,
        isFuture: key > todayKey,
      }
    })
  )

  const today = perDay.get(todayKey)
  return {
    weeks,
    todayMg: today?.caffeineMg ?? 0,
    todayCups: today?.cups ?? 0,
    residualNowMg: Math.round(residualNow),
    residualBedtimeMg: nowMs < bedtimeMs ? Math.round(residualBedtime) : null,
    currentStreak,
    longestStreak,
    activeDays: perDay.size,
  }
}

/** Heat level 0–4 for a day's cup count. */
export function getHeatLevel(cups: number): 0 | 1 | 2 | 3 | 4 {
  return Math.min(4, Math.max(0, cups)) as 0 | 1 | 2 | 3 | 4
}
