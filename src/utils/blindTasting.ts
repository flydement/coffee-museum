import type { CoffeeExhibit } from '../types/coffee'
import { getEquipmentGroupForMethod } from './equipment'
import { flavorDistance } from './platform'

export interface BlindRound {
  /** The exhibit the player has to identify. */
  answer: CoffeeExhibit
  /** Shuffled 4-option list that always contains the answer exactly once. */
  options: CoffeeExhibit[]
}

export const BLIND_OPTION_COUNT = 4

function shuffle<T>(items: T[], random: () => number): T[] {
  const list = [...items]
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

/**
 * Build one blind-tasting round.
 *
 * Distractors are sampled from three bands of flavor distance (near / middle / far) so a round is
 * never trivially guessable from one obvious outlier, yet the answer stays discoverable by palate.
 * `random` is injectable so unit tests can assert deterministic rounds.
 */
export function createBlindRound(
  exhibits: readonly CoffeeExhibit[],
  random: () => number = Math.random,
  excludeIds?: ReadonlySet<string>
): BlindRound | null {
  if (exhibits.length < BLIND_OPTION_COUNT) return null

  const answerPool =
    excludeIds && excludeIds.size > 0
      ? exhibits.filter((coffee) => !excludeIds.has(coffee.id))
      : exhibits
  const effectivePool = answerPool.length > 0 ? answerPool : exhibits

  const answerIndex = Math.min(
    effectivePool.length - 1,
    Math.max(0, Math.floor(random() * effectivePool.length))
  )
  const answer = effectivePool[answerIndex]

  const ranked = exhibits
    .filter((coffee) => coffee.id !== answer.id)
    .map((coffee) => ({ coffee, dist: flavorDistance(answer.flavorProfile, coffee.flavorProfile) }))
    .sort((a, b) => a.dist - b.dist)

  const distractorCount = BLIND_OPTION_COUNT - 1
  const picked = new Map<string, CoffeeExhibit>()
  const bands = [0.04, 0.5, 0.96]
  for (let i = 0; i < distractorCount; i++) {
    const ratio = bands[i % bands.length]
    const idx = Math.min(
      ranked.length - 1,
      Math.max(0, Math.round(ratio * (ranked.length - 1)))
    )
    let candidate = ranked[idx]?.coffee
    let guard = 0
    while (candidate && picked.has(candidate.id) && guard < ranked.length) {
      guard += 1
      candidate = ranked[(idx + guard) % ranked.length]?.coffee
    }
    if (candidate) picked.set(candidate.id, candidate)
  }

  // Top up deterministically if the catalog is small enough that bands collided.
  for (const { coffee } of ranked) {
    if (picked.size >= distractorCount) break
    if (!picked.has(coffee.id)) picked.set(coffee.id, coffee)
  }

  const options = shuffle([answer, ...picked.values()], random)
  return { answer, options }
}

export function getBlindRankLabel(streak: number): string {
  if (streak >= 12) return '传奇盲品宗师'
  if (streak >= 8) return '首席杯测师'
  if (streak >= 5) return '资深风味侦探'
  if (streak >= 3) return '进阶品鉴学徒'
  if (streak >= 1) return '初识风味的探索者'
  return '等待你的第一杯盲测'
}

export function getBlindHint(answer: CoffeeExhibit): string {
  const equipment = getEquipmentGroupForMethod(answer.method).label
  return `${equipment} · ${answer.roast} · ${answer.temperature}`
}

export function getBlindExtraClue(answer: CoffeeExhibit): string {
  return `${answer.origin} · ${answer.process}`
}
