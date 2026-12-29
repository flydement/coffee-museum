import type {
  CoffeeExhibit,
  CuratorBadge,
  FlavorPreference,
  FlavorProfile,
  SavedBrewRecord,
  TasteCustomizePreset,
} from '../types/coffee'
import {
  clampTuning,
  formatGrindDelta,
  isNeutralTuning,
  NEUTRAL_TUNING,
  type RecipeTuning,
} from './dialIn'
import { matchesEquipmentFilter } from './equipment'
import { scaleSteps } from './recipeText'

export {
  isSoundMuted,
  playGentleChime,
  setCafeAmbience,
  setSoundMuted,
  speakBrewPrompt,
  stopBrewSpeech,
} from './audio'

declare global {
  interface Window {
    coffeeMuseumDesktop?: {
      isDesktop: boolean
      platform: string
      versions: {
        electron: string
        chrome: string
      }
    }
    Capacitor?: {
      isNativePlatform?: () => boolean
      getPlatform?: () => string
    }
  }
}

export type RuntimePlatform = 'pc' | 'mobile-app' | 'pwa' | 'web'

export function detectRuntimePlatform(): {
  kind: RuntimePlatform
  label: string
  hint: string
} {
  if (typeof window === 'undefined') {
    return { kind: 'web', label: 'Web 展馆版', hint: '支持安装为 PWA 或打包至桌面与移动端' }
  }
  if (window.coffeeMuseumDesktop?.isDesktop) {
    return {
      kind: 'pc',
      label: 'PC 桌面客户端',
      hint: '快捷键：空格键 开始/暂停计时 · ←/→ 切换步骤',
    }
  }
  if (window.Capacitor?.isNativePlatform?.()) {
    const plat = window.Capacitor.getPlatform?.() ?? 'mobile'
    return {
      kind: 'mobile-app',
      label: plat === 'ios' ? 'iOS 原生 App' : 'Android 原生 App',
      hint: '原生移动端适配已启用',
    }
  }
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    Boolean((window.navigator as { standalone?: boolean }).standalone)
  if (isStandalone) {
    return {
      kind: 'pwa',
      label: 'PWA 独立应用',
      hint: '离线缓存与原生全屏体验已开启',
    }
  }
  return {
    kind: 'web',
    label: '全端 Web 版',
    hint: '自适应 PC / 平板 / 手机 · 支持快捷键与 PWA 安装',
  }
}

export function scoreExhibitMatch(
  coffee: CoffeeExhibit,
  pref: FlavorPreference
): number {
  const acidDiff = Math.abs(coffee.flavorProfile.acidity - pref.acidity)
  const sweetDiff = Math.abs(coffee.flavorProfile.sweetness - pref.sweetness)
  const bodyDiff = Math.abs(coffee.flavorProfile.body - pref.body)
  const bitterDiff = Math.abs(coffee.flavorProfile.bitterness - pref.bitterness)

  const avgDiff = (acidDiff + sweetDiff + bodyDiff + bitterDiff) / 4
  let score = Math.max(48, Math.round(100 - avgDiff * 0.72))

  if (pref.selectedMoods.length > 0) {
    const hits = pref.selectedMoods.filter((m) => coffee.moodTags.includes(m)).length
    if (hits > 0) {
      score = Math.min(99, score + hits * 8)
    } else {
      score = Math.max(45, score - 12)
    }
  }

  if (pref.style !== 'all' && coffee.category !== pref.style) {
    score = Math.max(40, score - 20)
  }
  if (pref.temperature !== 'all' && coffee.temperature !== pref.temperature) {
    score = Math.max(40, score - 14)
  }
  if (pref.equipment && pref.equipment !== 'all' && !matchesEquipmentFilter(coffee, pref.equipment)) {
    score = Math.max(35, score - 26)
  }

  return score
}

/**
 * Euclidean distance across the five flavor axes (normalized by axis count).
 * 0 = identical palate, 100 = polar opposites.
 */
export function flavorDistance(a: FlavorProfile, b: FlavorProfile): number {
  return Math.sqrt(
    ((a.acidity - b.acidity) ** 2 +
      (a.sweetness - b.sweetness) ** 2 +
      (a.body - b.body) ** 2 +
      (a.bitterness - b.bitterness) ** 2 +
      (a.aroma - b.aroma) ** 2) /
      5
  )
}

export function findSimilarExhibits(
  target: CoffeeExhibit,
  allCoffees: readonly CoffeeExhibit[],
  limit = 3
): { coffee: CoffeeExhibit; similarity: number }[] {
  if (!Number.isFinite(limit) || limit <= 0) return []
  const p = target.flavorProfile
  const targetMoodSet = new Set(target.moodTags)
  return allCoffees
    .filter((c) => c.id !== target.id)
    .map((coffee) => {
      const q = coffee.flavorProfile
      const dist = flavorDistance(p, q)
      let similarity = Math.max(52, Math.min(98, Math.round(100 - dist * 1.45)))
      if (coffee.category === target.category) similarity = Math.min(99, similarity + 2)
      if (coffee.temperature === target.temperature) similarity = Math.min(99, similarity + 1)
      let sharedMoods = 0
      for (const mood of coffee.moodTags) {
        if (targetMoodSet.has(mood)) sharedMoods += 1
      }
      if (sharedMoods > 0) similarity = Math.min(99, similarity + Math.min(3, sharedMoods))
      return { coffee, similarity, dist }
    })
    .sort((a, b) => b.similarity - a.similarity || a.dist - b.dist)
    .slice(0, Math.floor(limit))
    .map(({ coffee, similarity }) => ({ coffee, similarity }))
}

export const TASTE_PRESET_OPTIONS: {
  id: TasteCustomizePreset
  label: string
  shortHint: string
}[] = [
  { id: 'standard', label: '馆藏标准', shortHint: '策展师黄金平衡参数' },
  { id: 'sweet', label: '更甜润柔和', shortHint: '柔化酸苦 · 突出焦糖与果甜' },
  { id: 'bright', label: '更清爽花果', shortHint: '拉高水粉比 · 口感清透如茶' },
  { id: 'bold', label: '更浓郁醇厚', shortHint: '增加粉量 · 油脂与甜感更饱满' },
]

export function scaleRecipe(
  coffee: CoffeeExhibit,
  servings: number,
  tastePreset: TasteCustomizePreset = 'standard',
  tuning?: RecipeTuning | null
) {
  const personal = tuning ? clampTuning(coffee, tuning) : NEUTRAL_TUNING
  const safeServings = Number.isFinite(servings) ? servings : 1
  const factor = Math.max(0.5, Math.min(4, safeServings))

  let doseMultiplier = 1
  let waterMultiplier = 1
  let tempDelta = 0
  let coachNote = '按馆藏标准参数冲煮，平衡展现产区本味。'

  const isCold = coffee.recipe.waterTempC <= 15
  const isDark = coffee.roastValue >= 4

  if (tastePreset === 'sweet') {
    doseMultiplier = 1.04
    waterMultiplier = 0.97
    if (!isCold) {
      tempDelta = isDark ? -2 : 1
    }
    coachNote = isDark
      ? '已将水温微降 2°C 并略收尾段水量，抑制深烘苦涩、放大焦糖回甘。'
      : '已微提 1°C 水温并略增粉量，充分打开浅中烘果胶甜感、柔化尖酸。'
  } else if (tastePreset === 'bright') {
    doseMultiplier = 0.96
    waterMultiplier = 1.06
    if (!isCold) {
      tempDelta = -1
    }
    coachNote = '已适度拉大水粉比并微降 1°C 水温，让茶感与上扬花果香更清澈透亮。'
  } else if (tastePreset === 'bold') {
    doseMultiplier = 1.12
    waterMultiplier = 0.96
    coachNote = '已增加约 12% 咖啡粉量，带来更绵密的油脂醇厚度与浓郁挂杯感。'
  }

  // One multiplier keeps the final volume and every step target in agreement
  waterMultiplier *= 1 + personal.waterDelta / coffee.recipe.waterMl

  // Matcha and other delicate recipes start below the usual floor; never heat them up to it
  const minTempC = Math.min(82, coffee.recipe.waterTempC)
  const presetTempC = Math.min(96, Math.max(minTempC, coffee.recipe.waterTempC + tempDelta))
  const waterTempC = isCold
    ? coffee.recipe.waterTempC
    : personal.tempDelta === 0
      ? presetTempC
      : Math.min(98, Math.max(minTempC - 6, presetTempC + personal.tempDelta))

  return {
    factor,
    grindDelta: personal.grindDelta,
    doseGrams:
      Math.round(
        (coffee.recipe.doseGrams * doseMultiplier + personal.doseDelta) * factor * 10
      ) / 10,
    waterMl: Math.round(coffee.recipe.waterMl * factor * waterMultiplier),
    milkMl: coffee.recipe.milkMl ? Math.round(coffee.recipe.milkMl * factor) : undefined,
    iceGrams: coffee.recipe.iceGrams ? Math.round(coffee.recipe.iceGrams * factor) : undefined,
    waterTempC,
    coachNote,
    scaleTarget: (target?: number) =>
      typeof target === 'number'
        ? Math.round(target * factor * (target > coffee.recipe.waterMl ? 1 : waterMultiplier))
        : undefined,
  }
}

export function formatSeconds(totalSec: number): string {
  const clamped = Number.isFinite(totalSec) ? Math.max(0, Math.floor(totalSec)) : 0
  const mins = Math.floor(clamped / 60)
  const secs = clamped % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function formatRecipeShareText(
  coffee: CoffeeExhibit,
  servings = 1,
  tastePreset: TasteCustomizePreset = 'standard',
  tuning?: RecipeTuning | null
): string {
  const scaled = scaleRecipe(coffee, servings, tastePreset, tuning)
  const grindNote = formatGrindDelta(scaled.grindDelta)
  const presetLabel =
    TASTE_PRESET_OPTIONS.find((p) => p.id === tastePreset)?.label ?? '馆藏标准'
  const lines = [
    `☕ 拾光咖啡博物馆 · ${coffee.exhibitNo} ${coffee.name} (${coffee.englishName})`,
    `产区：${coffee.origin} | 烘焙：${coffee.roast} | 器具：${coffee.methodLabel}`,
    `风味：${coffee.flavorNotes.join(' · ')}`,
    `——— 冲煮参数（${servings} 杯 · ${presetLabel}${isNeutralTuning(tuning) ? '' : ' · 我的配方'}）———`,
    `• 咖啡粉量：${scaled.doseGrams} g`,
    `• 目标液量：${scaled.waterMl} ml`,
    ...(scaled.milkMl
      ? [`• 牛奶/辅料：${scaled.milkMl} ml（${coffee.recipe.milkLabel ?? '辅料'}）`]
      : []),
    ...(scaled.iceGrams ? [`• 冰块用量：${scaled.iceGrams} g`] : []),
    `• 建议水温：${scaled.waterTempC} °C`,
    `• 研磨参考：${coffee.recipe.grindDesc}${grindNote ? `，${grindNote}` : ''}`,
    `——— 分步冲煮节奏 ———`,
    ...scaleSteps(coffee, scaled).map((s, idx) => {
      const target = scaled.scaleTarget(s.targetWaterMl)
      const meta = [
        s.durationSec > 0 ? `${s.durationSec}s` : '准备',
        target ? `累计 ${target}ml` : '',
      ]
        .filter(Boolean)
        .join(' · ')
      return `${idx + 1}. ${s.title}（${meta}）：${s.instruction}`
    }),
  ]
  return lines.join('\n')
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

export function computeCuratorBadges(
  records: SavedBrewRecord[],
  allCoffees: readonly CoffeeExhibit[],
  bestQuizScore = 0
): CuratorBadge[] {
  const coffeeById = new Map<string, CoffeeExhibit>(allCoffees.map((c) => [c.id, c]))
  const uniqueIds = new Set<string>()
  let pourOverCount = 0
  let milkOrIcedCount = 0
  let retroCount = 0
  let noteCount = 0
  let phinCount = 0
  let slowCount = 0

  for (const r of records) {
    uniqueIds.add(r.coffeeId)
    if (r.tastingNote.trim().length >= 4) noteCount += 1
    const item = coffeeById.get(r.coffeeId)
    if (!item) continue
    if (item.category === '手冲黑咖') pourOverCount += 1
    else if (item.category === '意式奶咖' || item.category === '冰爽特调') milkOrIcedCount += 1
    else if (item.category === '复古器具') retroCount += 1
    if (item.method === 'phin') phinCount += 1
    if (item.method === 'nel' || item.method === 'icedrip' || item.method === 'claypot') {
      slowCount += 1
    }
  }

  return [
    {
      id: 'first-cup',
      title: '开馆第一杯',
      subtitle: '亲手完成并收藏你的第 1 杯馆藏咖啡',
      unlocked: records.length >= 1,
      progress: `${Math.min(1, records.length)} / 1`,
    },
    {
      id: 'pour-over-poet',
      title: '手冲慢时光',
      subtitle: '完成 2 次手冲黑咖分步冲煮',
      unlocked: pourOverCount >= 2,
      progress: `${Math.min(2, pourOverCount)} / 2`,
    },
    {
      id: 'milk-alchemist',
      title: '奶咖与特调师',
      subtitle: '制作 2 杯意式奶咖或冰爽特调',
      unlocked: milkOrIcedCount >= 2,
      progress: `${Math.min(2, milkOrIcedCount)} / 2`,
    },
    {
      id: 'retro-craftsman',
      title: '复古器具匠人',
      subtitle: '体验虹吸壶、土耳其壶、法压壶、爱乐压、摩卡壶或古法杯泡',
      unlocked: retroCount >= 2,
      progress: `${Math.min(2, retroCount)} / 2`,
    },
    {
      id: 'vietnam-nanyang-explorer',
      title: '南洋滴漏旅人',
      subtitle: '用越南/南洋 Phin 滴漏壶完成 2 款特色咖啡',
      unlocked: phinCount >= 2,
      progress: `${Math.min(2, phinCount)} / 2`,
    },
    {
      id: 'slow-ritualist',
      title: '慢器具修习者',
      subtitle: '用法兰绒、冰滴塔或陶壶完成 2 杯咖啡',
      unlocked: slowCount >= 2,
      progress: `${Math.min(2, slowCount)} / 2`,
    },
    {
      id: 'flavor-archivist',
      title: '风味品鉴策展人',
      subtitle: '为 3 杯咖啡写下专属风味品鉴手记',
      unlocked: noteCount >= 3,
      progress: `${Math.min(3, noteCount)} / 3`,
    },
    {
      id: 'world-collector',
      title: '风味环游收藏家',
      subtitle: '点亮 6 款不同馆藏咖啡展品',
      unlocked: uniqueIds.size >= 6,
      progress: `${Math.min(6, uniqueIds.size)} / 6`,
    },
    {
      id: 'master-curator',
      title: '博物馆荣誉馆长',
      subtitle: '点亮 10 款不同世界馆藏风味展品',
      unlocked: uniqueIds.size >= 10,
      progress: `${Math.min(10, uniqueIds.size)} / 10`,
    },
    {
      id: 'grand-encyclopedia',
      title: '百豆风味大藏家',
      subtitle: `在 ${allCoffees.length} 款常设大展中点亮 25 款不同世界咖啡`,
      unlocked: uniqueIds.size >= 25,
      progress: `${Math.min(25, uniqueIds.size)} / 25`,
    },
    {
      id: 'sommelier-scholar',
      title: '咖啡博物学者',
      subtitle: '在「风味博物」趣味问答单轮答对 4 题以上',
      unlocked: bestQuizScore >= 4,
      progress: `${Math.min(4, bestQuizScore)} / 4`,
    },
  ]
}

export function formatArchiveSummaryText(
  records: SavedBrewRecord[],
  totalCatalog: number,
  badges: CuratorBadge[]
): string {
  const uniqueCount = new Set(records.map((r) => r.coffeeId)).size
  const totalBeansG =
    Math.round(
      records.reduce((sum, r) => sum + (Number.isFinite(r.doseGrams) ? r.doseGrams : 0), 0) * 10
    ) / 10
  const avgRating =
    records.length > 0
      ? (records.reduce((sum, r) => sum + r.rating, 0) / records.length).toFixed(1)
      : '—'
  const unlockedNames = badges.filter((b) => b.unlocked).map((b) => b.title)
  const latestNames = records.slice(0, 3).map((r) => r.coffeeName)

  return [
    `☕ 我的「拾光咖啡博物馆」个人馆藏年鉴`,
    `• 累计手冲/制作：${records.length} 杯（总耗豆 ${totalBeansG} g）`,
    `• 已点亮世界展品：${uniqueCount} / ${totalCatalog} 款`,
    `• 平均风味评分：${avgRating} ★`,
    `• 已获策展徽章（${unlockedNames.length}/${badges.length}）：${unlockedNames.length > 0 ? unlockedNames.join(' · ') : '探索启程中'}`,
    ...(latestNames.length > 0 ? [`• 最近品鉴：${latestNames.join(' / ')}`] : []),
    `体验地址：https://flydement.github.io/coffee-museum/`,
  ].join('\n')
}

/**
 * Compute remaining countdown seconds from a wall-clock deadline timestamp.
 * Resilient to mobile browser background throttling where setInterval drifts or pauses.
 */
export function computeRemainingFromDeadline(
  deadlineMs: number,
  nowMs: number = Date.now()
): number {
  const diffMs = deadlineMs - nowMs
  if (!Number.isFinite(diffMs) || diffMs <= 0) return 0
  return Math.ceil(diffMs / 1000)
}

/**
 * Trigger a subtle mobile haptic vibration cue when supported by the device.
 */
export function triggerHaptic(kind: 'tick' | 'step' | 'complete'): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
  try {
    if (kind === 'tick') {
      navigator.vibrate(12)
    } else if (kind === 'step') {
      navigator.vibrate([28, 40, 28])
    } else {
      navigator.vibrate([36, 48, 36, 48, 65])
    }
  } catch {
    // Ignore unsupported vibration errors
  }
}

/**
 * Return the previous or next exhibit in a given browsing list (with wrap-around),
 * plus its 0-based index and total count for gallery specimen modal navigation.
 */
export function getAdjacentExhibit(
  list: readonly CoffeeExhibit[],
  currentId: string,
  delta: -1 | 1
): { exhibit: CoffeeExhibit | null; index: number; total: number } {
  const total = list.length
  if (total === 0) return { exhibit: null, index: -1, total: 0 }
  const currentIdx = list.findIndex((item) => item.id === currentId)
  if (currentIdx < 0) {
    return { exhibit: list[0], index: 0, total }
  }
  if (total === 1) {
    return { exhibit: list[0], index: 0, total: 1 }
  }
  const nextIdx = (currentIdx + delta + total) % total
  return { exhibit: list[nextIdx], index: nextIdx, total }
}

let activeModalScrollLocks = 0

/**
 * Reference-counted body scroll lock so stacked modals (e.g., SpecimenModal + QuickFinder)
 * do not prematurely unlock page scrolling when the top-most modal closes.
 */
export function acquireModalScrollLock(): () => void {
  if (typeof document === 'undefined') return () => {}
  activeModalScrollLocks += 1
  if (activeModalScrollLocks === 1) {
    document.body.classList.add('modal-open')
  }
  let released = false
  return () => {
    if (released) return
    released = true
    activeModalScrollLocks = Math.max(0, activeModalScrollLocks - 1)
    if (activeModalScrollLocks === 0) {
      document.body.classList.remove('modal-open')
    }
  }
}


