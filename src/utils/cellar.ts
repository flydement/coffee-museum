import type {
  CoffeeBean,
  CoffeeExhibit,
  RoastLevel,
  SavedBrewRecord,
} from '../types/coffee'
import type { BeanCaffeineTypeId } from './calculator'
import { daysBetween, parseDateKey, toDateKey } from './localDate'

export const ROAST_LEVELS: readonly RoastLevel[] = [
  '极浅烘',
  '浅烘',
  '中浅烘',
  '中烘',
  '中深烘',
  '深烘',
]

export const MAX_BEAN_GRAMS = 5000
const GRAMS_PER_CUP = 15
const CAFFEINE_TYPES = new Set<BeanCaffeineTypeId>(['arabica', 'robusta-blend', 'decaf'])

/**
 * Days after roasting: degassing ends at `restDays`, peak flavor ends at `peakUntil`, and the bag
 * is best finished by `useBy`. Lighter roasts degas slower and keep longer.
 */
const FRESHNESS_WINDOWS: Record<
  RoastLevel,
  { restDays: number; peakUntil: number; useBy: number }
> = {
  极浅烘: { restDays: 14, peakUntil: 50, useBy: 75 },
  浅烘: { restDays: 10, peakUntil: 45, useBy: 70 },
  中浅烘: { restDays: 8, peakUntil: 40, useBy: 60 },
  中烘: { restDays: 7, peakUntil: 35, useBy: 55 },
  中深烘: { restDays: 5, peakUntil: 28, useBy: 45 },
  深烘: { restDays: 4, peakUntil: 24, useBy: 40 },
}

export type FreshnessStage = 'resting' | 'peak' | 'fading' | 'stale'

export interface BeanFreshness {
  stage: FreshnessStage
  label: string
  hint: string
  ageDays: number
}

export function getBeanFreshness(
  bean: Pick<CoffeeBean, 'roast' | 'roastDate'>,
  now: Date = new Date()
): BeanFreshness | null {
  const roastedOn = parseDateKey(bean.roastDate)
  if (!roastedOn) return null
  const ageDays = Math.max(0, daysBetween(roastedOn, now))
  const { restDays, peakUntil, useBy } = FRESHNESS_WINDOWS[bean.roast]
  if (ageDays < restDays) {
    return {
      stage: 'resting',
      label: '养豆中',
      hint: `再养 ${restDays - ageDays} 天进入最佳赏味期`,
      ageDays,
    }
  }
  if (ageDays <= peakUntil) {
    const left = peakUntil - ageDays
    return {
      stage: 'peak',
      label: '最佳赏味',
      hint: left > 0 ? `最佳赏味期还有 ${left} 天` : '今天是最佳赏味期最后一天',
      ageDays,
    }
  }
  if (ageDays <= useBy) {
    return {
      stage: 'fading',
      label: '尽快喝完',
      hint: '香气开始减弱，可略调细研磨或改做奶咖、冷萃',
      ageDays,
    }
  }
  return {
    stage: 'stale',
    label: '风味已过季',
    hint: '建议做冷萃、咖啡冻，或留作练习用豆',
    ageDays,
  }
}

const roundGrams = (g: number) => Math.round(g * 10) / 10

export interface BeanStock {
  bean: CoffeeBean
  usedGrams: number
  remainingGrams: number
  brewCount: number
  cupsLeft: number
}

/**
 * Stock is derived from the archive rather than stored, so deleting, importing or syncing brew
 * records can never leave the remaining weight out of step with them.
 */
export function computeBeanStocks(
  beans: readonly CoffeeBean[],
  records: readonly SavedBrewRecord[]
): BeanStock[] {
  const usage = new Map<string, { grams: number; count: number }>()
  for (const rec of records) {
    if (!rec.beanId) continue
    const entry = usage.get(rec.beanId) ?? { grams: 0, count: 0 }
    entry.grams += Number.isFinite(rec.doseGrams) ? rec.doseGrams : 0
    entry.count += 1
    usage.set(rec.beanId, entry)
  }
  return beans.map((bean) => {
    const used = usage.get(bean.id) ?? { grams: 0, count: 0 }
    const remainingGrams = roundGrams(
      Math.max(0, bean.initialGrams + bean.adjustGrams - used.grams)
    )
    return {
      bean,
      usedGrams: roundGrams(used.grams),
      remainingGrams,
      brewCount: used.count,
      cupsLeft: Math.floor(remainingGrams / GRAMS_PER_CUP),
    }
  })
}

/** The `adjustGrams` that makes the derived stock equal what the scale actually shows. */
export function getAdjustmentForRemaining(stock: BeanStock, actualGrams: number): number {
  const target = Math.min(MAX_BEAN_GRAMS, Math.max(0, actualGrams))
  return roundGrams(target - stock.bean.initialGrams + stock.usedGrams)
}

function toBigrams(text: string): Set<string> {
  const grams = new Set<string>()
  for (const run of text.toLowerCase().match(/[\u4e00-\u9fff]+|[a-z0-9]+/g) ?? []) {
    if (/^[a-z0-9]/.test(run)) {
      if (run.length > 2) grams.add(run)
      continue
    }
    for (let i = 0; i < run.length - 1; i += 1) grams.add(run.slice(i, i + 2))
  }
  for (const generic of ['咖啡', '精品', '拼配', '手冲', '意式', '庄园']) grams.delete(generic)
  return grams
}

/** Exhibits whose recipe suits a bag: closest roast first, boosted by shared origin / process and plain brews. */
export function recommendExhibitsForBean(
  bean: CoffeeBean,
  exhibits: readonly CoffeeExhibit[],
  limit = 3
): CoffeeExhibit[] {
  const beanGrams = toBigrams(`${bean.name} ${bean.origin}`)
  const beanRoast = ROAST_LEVELS.indexOf(bean.roast)
  return exhibits
    .map((coffee) => {
      const roastGap = Math.abs(ROAST_LEVELS.indexOf(coffee.roast) - beanRoast)
      let shared = 0
      for (const gram of toBigrams(`${coffee.name} ${coffee.origin} ${coffee.process}`)) {
        if (beanGrams.has(gram)) shared += 1
      }
      // Plain brews need nothing but the beans, unlike milk drinks and iced specials
      const isPlainBrew = coffee.category === '手冲黑咖' || coffee.category === '复古器具'
      const score = Math.min(4, shared) * 1.5 - roastGap * 2 + (isPlainBrew ? 3 : 0)
      return { coffee, score }
    })
    .sort((a, b) => b.score - a.score || a.coffee.exhibitNo.localeCompare(b.coffee.exhibitNo))
    .slice(0, Math.max(0, limit))
    .map(({ coffee }) => coffee)
}

/** Validate a bean from localStorage or an imported backup; `null` when it is unusable. */
export function sanitizeBean(raw: unknown): CoffeeBean | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Partial<CoffeeBean>
  if (typeof item.id !== 'string' || !item.id.trim()) return null
  if (typeof item.name !== 'string' || !item.name.trim()) return null
  if (typeof item.initialGrams !== 'number' || !(item.initialGrams > 0)) return null
  const createdAt =
    typeof item.createdAt === 'string' && !Number.isNaN(Date.parse(item.createdAt))
      ? item.createdAt
      : new Date().toISOString()
  return {
    id: item.id.trim(),
    name: item.name.trim().slice(0, 60),
    origin: typeof item.origin === 'string' ? item.origin.trim().slice(0, 60) : '',
    roast: ROAST_LEVELS.includes(item.roast as RoastLevel) ? (item.roast as RoastLevel) : '中烘',
    roastDate:
      typeof item.roastDate === 'string' && parseDateKey(item.roastDate)
        ? item.roastDate
        : toDateKey(new Date(createdAt)),
    initialGrams: roundGrams(Math.min(MAX_BEAN_GRAMS, item.initialGrams)),
    adjustGrams:
      typeof item.adjustGrams === 'number' && Number.isFinite(item.adjustGrams)
        ? roundGrams(item.adjustGrams)
        : 0,
    caffeineType: CAFFEINE_TYPES.has(item.caffeineType as BeanCaffeineTypeId)
      ? (item.caffeineType as BeanCaffeineTypeId)
      : 'arabica',
    createdAt,
  }
}
