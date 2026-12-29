import type { CoffeeExhibit } from '../types/coffee'

/** Personal offsets from the museum recipe, stored per exhibit for a single serving. */
export interface RecipeTuning {
  doseDelta: number // grams
  waterDelta: number // ml
  tempDelta: number // °C
  grindDelta: number // grinder clicks; negative = finer
}

export type RecipeTunings = Record<string, RecipeTuning>

export type TasteFeedbackId = 'perfect' | 'sour' | 'bitter' | 'weak' | 'strong'

export const NEUTRAL_TUNING: RecipeTuning = {
  doseDelta: 0,
  waterDelta: 0,
  tempDelta: 0,
  grindDelta: 0,
}

export const TASTE_FEEDBACK_OPTIONS: { id: TasteFeedbackId; label: string }[] = [
  { id: 'perfect', label: '刚刚好' },
  { id: 'sour', label: '偏酸发尖' },
  { id: 'bitter', label: '偏苦发涩' },
  { id: 'weak', label: '太淡' },
  { id: 'strong', label: '太浓' },
]

const MAX_TEMP_DELTA = 6
const MAX_GRIND_DELTA = 5

type RecipeSource = Pick<CoffeeExhibit, 'recipe'>

const roundTo = (value: number, step: number) => {
  const rounded = Math.round(value / step) * step
  return Math.round(rounded * 10) / 10 + 0 // `+ 0` normalizes -0
}

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value))

/** Cold recipes use ice water, so only dose, volume and grind can be tuned. */
export function canTuneTemperature(coffee: RecipeSource): boolean {
  return coffee.recipe.waterTempC > 15
}

export function getTuningSteps(coffee: RecipeSource): { dose: number; water: number } {
  const { waterMl } = coffee.recipe
  return { dose: 0.5, water: waterMl <= 60 ? 2 : waterMl <= 160 ? 5 : 10 }
}

export function clampTuning(coffee: RecipeSource, tuning: RecipeTuning): RecipeTuning {
  const { doseGrams, waterMl } = coffee.recipe
  return {
    doseDelta: roundTo(clamp(tuning.doseDelta, Math.floor(doseGrams * 0.3 * 2) / 2), 0.5),
    waterDelta: roundTo(clamp(tuning.waterDelta, Math.floor(waterMl * 0.3)), 1),
    tempDelta: canTuneTemperature(coffee)
      ? roundTo(clamp(tuning.tempDelta, MAX_TEMP_DELTA), 1)
      : 0,
    grindDelta: roundTo(clamp(tuning.grindDelta, MAX_GRIND_DELTA), 1),
  }
}

export function isNeutralTuning(tuning: RecipeTuning | undefined | null): boolean {
  return (
    !tuning ||
    (tuning.doseDelta === 0 &&
      tuning.waterDelta === 0 &&
      tuning.tempDelta === 0 &&
      tuning.grindDelta === 0)
  )
}

export function isSameTuning(a: RecipeTuning, b: RecipeTuning): boolean {
  return (
    a.doseDelta === b.doseDelta &&
    a.waterDelta === b.waterDelta &&
    a.tempDelta === b.tempDelta &&
    a.grindDelta === b.grindDelta
  )
}

const signed = (value: number, unit: string) => `${value > 0 ? '+' : '−'}${Math.abs(value)}${unit}`

export function formatGrindDelta(grindDelta: number): string {
  if (grindDelta === 0) return ''
  return `研磨调${grindDelta < 0 ? '细' : '粗'} ${Math.abs(grindDelta)} 格`
}

/** e.g. `粉 +0.5g · 水温 −1°C · 研磨调细 1 格`; empty for the museum standard. */
export function describeTuning(tuning: RecipeTuning): string {
  return [
    tuning.doseDelta !== 0 ? `粉 ${signed(tuning.doseDelta, 'g')}` : '',
    tuning.waterDelta !== 0 ? `水 ${signed(tuning.waterDelta, 'ml')}` : '',
    tuning.tempDelta !== 0 ? `水温 ${signed(tuning.tempDelta, '°C')}` : '',
    formatGrindDelta(tuning.grindDelta),
  ]
    .filter(Boolean)
    .join(' · ')
}

/**
 * Turn "how did it taste" into the next recipe. Sour/bitter are extraction problems (grind, then
 * temperature); weak/strong are strength problems (dose). One small change at a time.
 */
export function tuneFromFeedback(
  coffee: RecipeSource,
  current: RecipeTuning,
  feedback: TasteFeedbackId
): { tuning: RecipeTuning; reason: string } {
  if (feedback === 'perfect') {
    return { tuning: clampTuning(coffee, current), reason: '这套参数适合你，保持不变就好。' }
  }
  const next = { ...current }
  const hot = canTuneTemperature(coffee)
  const doseStep = Math.max(0.5, roundTo(coffee.recipe.doseGrams * 0.06, 0.5))
  let reason: string
  if (feedback === 'sour') {
    next.grindDelta -= 1
    next.tempDelta += 1
    reason = hot
      ? '发尖的酸多半是没萃够：磨细一点、水热一点，把甜味带出来。'
      : '发尖的酸多半是没萃够：磨细一点，时间也可以再放长些。'
  } else if (feedback === 'bitter') {
    next.grindDelta += 1
    next.tempDelta -= 1
    reason = hot
      ? '苦涩多半是萃过头了：磨粗一点、水凉一点，就会干净许多。'
      : '苦涩多半是萃过头了：磨粗一点，时间也可以缩短些。'
  } else if (feedback === 'weak') {
    next.doseDelta += doseStep
    reason = '味道对但太淡，加一点粉就行，其他不用动。'
  } else {
    next.doseDelta -= doseStep
    reason = '味道对但太浓，少放一点粉，还能省豆子。'
  }
  const tuning = clampTuning(coffee, next)
  return isSameTuning(tuning, clampTuning(coffee, current))
    ? { tuning, reason: '已经调到头了。再调可能不是参数的问题，可以换一支豆子试试。' }
    : { tuning, reason }
}

function sanitizeTuning(value: unknown): RecipeTuning | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  const num = (key: keyof RecipeTuning) => {
    const n = raw[key]
    return typeof n === 'number' && Number.isFinite(n) ? n : 0
  }
  const tuning = {
    doseDelta: num('doseDelta'),
    waterDelta: num('waterDelta'),
    tempDelta: num('tempDelta'),
    grindDelta: num('grindDelta'),
  }
  return isNeutralTuning(tuning) ? null : tuning
}

export function sanitizeTunings(value: unknown): RecipeTunings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return Object.fromEntries(
    Object.entries(value)
      .map(([id, raw]) => [id, sanitizeTuning(raw)] as const)
      .filter((entry): entry is readonly [string, RecipeTuning] => entry[1] !== null)
  )
}

/** Returns a new map; the neutral recipe is stored as "no entry". */
export function setTuning(
  tunings: RecipeTunings,
  coffeeId: string,
  tuning: RecipeTuning | null
): RecipeTunings {
  const next = { ...tunings }
  if (!tuning || isNeutralTuning(tuning)) delete next[coffeeId]
  else next[coffeeId] = tuning
  return next
}
