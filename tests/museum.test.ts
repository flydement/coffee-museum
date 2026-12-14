import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  BREW_TROUBLESHOOT_CASES,
  COFFEE_ORIGINS,
  COFFEE_TRIVIA_QUESTIONS,
  FLAVOR_WHEEL_FAMILIES,
  PROCESS_GUIDES,
  ROAST_STAGES,
} from '../src/data/atlas.ts'
import {
  CORE_COFFEE_EXHIBITS,
  getCachedFullCatalog,
  loadExhibitExtras,
  loadFullCoffeeCatalog,
} from '../src/data/catalogLoader.ts'
import { TOTAL_CATALOG_COUNT } from '../src/data/coffeesCore.ts'
import {
  COFFEE_EXHIBITS,
  CURATOR_SCENARIOS,
  MOOD_FLAVOR_OPTIONS,
} from '../src/data/coffees.ts'
import { EXHIBIT_EXTRAS, getDailyFeaturedIndex } from '../src/data/exhibitExtras.ts'
import type { SavedBrewRecord } from '../src/types/coffee.ts'
import { formatArchiveCsv, sanitizeImportedRecord } from '../src/utils/archive.ts'
import {
  buildBeginnerRecipeSummary,
  buildBeginnerStepCue,
  formatGrindEveryday,
  formatHouseholdDose,
  formatHouseholdVolume,
  formatTempEveryday,
  getPrepEquipmentCheckLabel,
} from '../src/utils/beginnerGuide.ts'
import {
  BEAN_CAFFEINE_OPTIONS,
  BREW_CALC_PRESETS,
  CALC_STYLE_PRACTICE_IDS,
  calculateBrewMetrics,
  formatBrewCalcShareText,
} from '../src/utils/calculator.ts'
import {
  EQUIPMENT_FILTER_GROUPS,
  getEquipmentGroupForMethod,
  matchesEquipmentFilter,
} from '../src/utils/equipment.ts'
import { isColdBrewRecord } from '../src/utils/exportCard.ts'
import {
  acquireModalScrollLock,
  computeCuratorBadges,
  computeRemainingFromDeadline,
  findSimilarExhibits,
  formatArchiveSummaryText,
  formatRecipeShareText,
  getAdjacentExhibit,
  formatSeconds,
  isSoundMuted,
  scaleRecipe,
  scoreExhibitMatch,
  setSoundMuted,
  triggerHaptic,
} from '../src/utils/platform.ts'
import { buildMuseumHash, parseMuseumHash } from '../src/utils/router.ts'
import { matchesCatalogQuery, searchMuseumCatalog } from '../src/utils/search.ts'
import {
  BLIND_OPTION_COUNT,
  createBlindRound,
  getBlindHint,
  getBlindRankLabel,
} from '../src/utils/blindTasting.ts'
import { getCatalogIndex, getExhibitById } from '../src/utils/catalogIndex.ts'
import { flavorDistance } from '../src/utils/platform.ts'

describe('Coffee Museum Catalog & Data Integrity', () => {
  it('has 154 unique exhibits across 4 categories with valid steps, moods, and editorial extras', () => {
    assert.equal(COFFEE_EXHIBITS.length, 154)
    const ids = new Set<string>()
    const nos = new Set<string>()
    const names = new Set<string>()
    const categoryCounts = new Map<string, number>()
    const validMoods = new Set<string>(MOOD_FLAVOR_OPTIONS.map((m) => m.id))

    for (const coffee of COFFEE_EXHIBITS) {
      assert.ok(!ids.has(coffee.id), `Duplicate exhibit id: ${coffee.id}`)
      assert.ok(!nos.has(coffee.exhibitNo), `Duplicate exhibitNo: ${coffee.exhibitNo}`)
      assert.ok(!names.has(coffee.name), `Duplicate exhibit name: ${coffee.name}`)
      ids.add(coffee.id)
      nos.add(coffee.exhibitNo)
      names.add(coffee.name)
      categoryCounts.set(coffee.category, (categoryCounts.get(coffee.category) ?? 0) + 1)

      // Every exhibit must have editorial pairing/fortune metadata
      const extra = EXHIBIT_EXTRAS[coffee.id]
      assert.ok(extra, `Missing EXHIBIT_EXTRAS entry for ${coffee.id}`)
      assert.ok(extra.pairing.length > 0)
      assert.ok(extra.tastingWindow.length > 0)
      assert.ok(extra.fortune.length > 0)

      // Every mood tag must be a recognized MOOD_FLAVOR_OPTIONS id
      for (const mood of coffee.moodTags) {
        assert.ok(validMoods.has(mood), `Invalid mood tag "${mood}" on ${coffee.id}`)
      }

      // Steps must have unique IDs and monotonically non-decreasing cumulative targetWaterMl
      assert.ok(coffee.steps.length >= 3, `${coffee.id} should have at least 3 steps`)
      const stepIds = new Set<string>()
      let prevTarget = 0
      for (const step of coffee.steps) {
        assert.ok(!stepIds.has(step.id), `Duplicate step id "${step.id}" in ${coffee.id}`)
        stepIds.add(step.id)
        if (typeof step.targetWaterMl === 'number') {
          assert.ok(
            step.targetWaterMl >= prevTarget,
            `${coffee.id} step ${step.id} targetWaterMl regressed (${prevTarget} -> ${step.targetWaterMl})`
          )
          prevTarget = step.targetWaterMl
        }
      }
    }

    assert.equal(categoryCounts.get('手冲黑咖'), 40)
    assert.equal(categoryCounts.get('意式奶咖'), 37)
    assert.equal(categoryCounts.get('冰爽特调'), 38)
    assert.equal(categoryCounts.get('复古器具'), 39)
  })

  it('covers 15 distinct brew methods, 11 richly populated equipment filter groups, 4 zero-filter mug drinks, 10 Vietnamese Phin drinks, and v6.0+ exhibits', () => {
    const methods = new Set(COFFEE_EXHIBITS.map((c) => c.method))
    assert.equal(methods.size, 15)

    // Verify EQUIPMENT_FILTER_GROUPS partition all 15 brew methods cleanly and sum to 154
    assert.equal(EQUIPMENT_FILTER_GROUPS.length, 11)
    const coveredMethods = new Set<string>()
    let totalMatched = 0
    for (const group of EQUIPMENT_FILTER_GROUPS) {
      for (const m of group.methods) {
        assert.ok(!coveredMethods.has(m), `Duplicate method ${m} across equipment groups`)
        coveredMethods.add(m)
      }
      const matched = COFFEE_EXHIBITS.filter((c) => matchesEquipmentFilter(c, group.id))
      assert.ok(matched.length >= 3, `Equipment filter ${group.id} matches fewer than 3 exhibits (${matched.length})`)
      totalMatched += matched.length
    }
    assert.equal(coveredMethods.size, 15)
    assert.equal(totalMatched, 154)

    // Verify key equipment group counts (including 4 zero-filter mug-steep drinks)
    const mugDrinks = COFFEE_EXHIBITS.filter((c) => matchesEquipmentFilter(c, 'mug'))
    assert.equal(mugDrinks.length, 4)
    assert.equal(getEquipmentGroupForMethod('mug').label, '马克杯直冲')
    for (const mugCoffee of mugDrinks) {
      assert.equal(mugCoffee.method, 'mug')
      assert.ok(
        mugCoffee.equipment.every(
          (eq) => !eq.includes('滤纸') || eq.includes('无需滤纸') || eq.includes('免滤纸')
        ),
        `Mug coffee ${mugCoffee.id} should not require filter paper`
      )
    }
    assert.equal(COFFEE_EXHIBITS.filter((c) => matchesEquipmentFilter(c, 'phin')).length, 10)
    assert.equal(COFFEE_EXHIBITS.filter((c) => matchesEquipmentFilter(c, 'frenchpress')).length, 6)
    assert.equal(COFFEE_EXHIBITS.filter((c) => matchesEquipmentFilter(c, 'moka')).length, 5)
    assert.equal(COFFEE_EXHIBITS.filter((c) => matchesEquipmentFilter(c, 'syphon')).length, 5)
    assert.equal(COFFEE_EXHIBITS.filter((c) => matchesEquipmentFilter(c, 'clever')).length, 5)
    assert.equal(COFFEE_EXHIBITS.filter((c) => matchesEquipmentFilter(c, 'aeropress')).length, 5)
    assert.equal(COFFEE_EXHIBITS.filter((c) => matchesEquipmentFilter(c, 'turkish')).length, 3)
    assert.equal(getEquipmentGroupForMethod('phin').label, '越南滴漏壶')

    const yunnanHoney = COFFEE_EXHIBITS.find((c) => c.id === 'yunnan-puer-wildflower-honey')
    assert.ok(yunnanHoney)
    assert.equal(yunnanHoney.exhibitNo, 'EXH-33')
    assert.equal(yunnanHoney.category, '手冲黑咖')
    assert.ok(yunnanHoney.process.includes('蜜处理'))

    const v60SampleIds = [
      'honduras-sherry-cask-v60',
      'taiwan-alishan-geisha-v60',
      'colombia-huila-decaf-v60',
      'black-sesame-velvet-latte',
      'nitro-velvet-cold-brew',
      'japanese-coffee-jelly-latte',
      'vietnam-yogurt-ca-phe-sua-chua',
      'cuban-cafecito-moka-espuma',
      'brazil-cerrado-mug-steep',
      'yunnan-red-honey-mug-steep',
      'ethiopia-cupping-bowl-mug-brew',
      'java-kopi-tubruk-mug-brew',
    ]
    for (const id of v60SampleIds) {
      assert.ok(
        COFFEE_EXHIBITS.some((c) => c.id === id),
        `Missing expected v6.0 exhibit ${id}`
      )
    }

    const monsoon = COFFEE_EXHIBITS.find((c) => c.id === 'monsoon-malabar-flannel')
    assert.ok(monsoon)
    const pour2 = monsoon.steps.find((s) => s.id === 'pour-2')
    assert.equal(pour2?.isPouring, true)
  })

  it('matches >= 1 exhibit for every Atlas origin (16), flavor wheel family, roast stage, and process guide', () => {
    const idSet = new Set(COFFEE_EXHIBITS.map((c) => c.id))
    assert.equal(COFFEE_ORIGINS.length, 16)

    for (const origin of COFFEE_ORIGINS) {
      const matched = COFFEE_EXHIBITS.filter((c) =>
        origin.matchKeywords.some(
          (kw) => c.origin.includes(kw) || c.storyYear.includes(kw) || c.name.includes(kw)
        )
      )
      assert.ok(matched.length >= 1, `Origin ${origin.id} matches 0 exhibits`)
    }

    // Every single exhibit out of all 150 must map to at least one Atlas origin region
    const unmatchedByAtlas = COFFEE_EXHIBITS.filter(
      (c) =>
        !COFFEE_ORIGINS.some((o) =>
          o.matchKeywords.some(
            (kw) => c.origin.includes(kw) || c.storyYear.includes(kw) || c.name.includes(kw)
          )
        )
    )
    assert.equal(unmatchedByAtlas.length, 0, `Unmatched Atlas exhibits: ${unmatchedByAtlas.map((c) => c.id).join(', ')}`)

    for (const fam of FLAVOR_WHEEL_FAMILIES) {
      const matched = COFFEE_EXHIBITS.filter((c) => {
        const text = `${c.flavorNotes.join(' ')} ${c.moodTags.join(' ')} ${c.name}`
        return fam.matchKeywords.some((kw) => text.includes(kw))
      })
      assert.ok(matched.length >= 1, `Flavor wheel family ${fam.id} matches 0 exhibits`)
    }

    for (const stage of ROAST_STAGES) {
      const matched = COFFEE_EXHIBITS.filter((c) => c.roastValue === stage.level)
      assert.ok(matched.length >= 1, `Roast stage ${stage.level} matches 0 exhibits`)
    }

    for (const proc of PROCESS_GUIDES) {
      const matched = COFFEE_EXHIBITS.filter((c) =>
        proc.matchKeywords.some((kw) => c.process.includes(kw))
      )
      assert.ok(matched.length >= 1, `Process ${proc.id} matches 0 exhibits`)
    }

    for (const tc of BREW_TROUBLESHOOT_CASES) {
      assert.ok(
        idSet.has(tc.practiceExhibitId),
        `Troubleshooter case ${tc.id} points to invalid exhibit ${tc.practiceExhibitId}`
      )
    }

    for (const [style, pair] of Object.entries(CALC_STYLE_PRACTICE_IDS)) {
      for (const exId of pair) {
        assert.ok(idSet.has(exId), `Calculator practice exhibit ${style} -> ${exId} missing`)
      }
    }

    assert.ok(COFFEE_TRIVIA_QUESTIONS.length >= 24)
    for (const q of COFFEE_TRIVIA_QUESTIONS) {
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length)
    }
    assert.equal(CURATOR_SCENARIOS.length, 8)
  })
})

describe('Brewing & Matching Algorithms', () => {
  it('scales recipes accurately for servings and taste presets', () => {
    const yirga = COFFEE_EXHIBITS.find((c) => c.id === 'yirgacheffe-v60')!
    const dark = COFFEE_EXHIBITS.find((c) => c.id === 'mandheling-nel')!
    const cold = COFFEE_EXHIBITS.find((c) => c.id === 'kyoto-cold-brew')!

    const std2x = scaleRecipe(yirga, 2, 'standard')
    assert.equal(std2x.doseGrams, 30)
    assert.equal(std2x.waterMl, 450)
    assert.equal(std2x.waterTempC, 92)

    const sweetLight = scaleRecipe(yirga, 1, 'sweet')
    assert.equal(sweetLight.waterTempC, 93)
    assert.ok(sweetLight.doseGrams > yirga.recipe.doseGrams)

    const sweetDark = scaleRecipe(dark, 1, 'sweet')
    assert.equal(sweetDark.waterTempC, 83)

    const boldCold = scaleRecipe(cold, 1, 'bold')
    assert.equal(boldCold.waterTempC, 4)
    assert.ok(boldCold.doseGrams > cold.recipe.doseGrams)
  })

  it('ranks matching coffee higher for aligned flavor preferences', () => {
    const yirga = COFFEE_EXHIBITS.find((c) => c.id === 'yirgacheffe-v60')!
    const mandheling = COFFEE_EXHIBITS.find((c) => c.id === 'mandheling-nel')!
    const floralPref = CURATOR_SCENARIOS[0].preference

    const yirgaScore = scoreExhibitMatch(yirga, floralPref)
    const mandScore = scoreExhibitMatch(mandheling, floralPref)
    assert.ok(yirgaScore > mandScore, `Expected yirga (${yirgaScore}) > mandheling (${mandScore})`)
  })

  it('computes all 10 curator badges and archive yearbook report accurately', () => {
    const makeRec = (coffeeId: string, idx: number): SavedBrewRecord => {
      const c = COFFEE_EXHIBITS.find((x) => x.id === coffeeId)!
      return {
        recordId: `rec-${idx}`,
        catalogNumber: `#2026-00${idx}`,
        coffeeId: c.id,
        coffeeName: c.name,
        englishName: c.englishName,
        exhibitNo: c.exhibitNo,
        methodLabel: c.methodLabel,
        temperature: c.temperature,
        servings: 1,
        doseGrams: c.recipe.doseGrams,
        waterMl: c.recipe.waterMl,
        waterTempC: c.recipe.waterTempC,
        rating: 5,
        tastingNote: '风味层次分明且甜感干净',
        brewedAt: '2026-11-26T08:00:00.000Z',
        flavorNotes: c.flavorNotes,
        flavorProfile: c.flavorProfile,
        palette: c.palette,
      }
    }

    const sampleRecords = [
      'yirgacheffe-v60',
      'panama-geisha',
      'velvet-flat-white',
      'osmanthus-oat-dirty',
      'italian-moka-pot',
      'costa-rica-french-press',
      'hanoi-egg-coffee',
      'saigon-ca-phe-sua-da',
    ].map(makeRec)

    const badges = computeCuratorBadges(sampleRecords, COFFEE_EXHIBITS, 5)
    assert.equal(badges.length, 10)
    assert.equal(badges.find((b) => b.id === 'first-cup')?.unlocked, true)
    assert.equal(badges.find((b) => b.id === 'pour-over-poet')?.unlocked, true)
    assert.equal(badges.find((b) => b.id === 'milk-alchemist')?.unlocked, true)
    assert.equal(badges.find((b) => b.id === 'retro-craftsman')?.unlocked, true)
    assert.equal(badges.find((b) => b.id === 'vietnam-nanyang-explorer')?.unlocked, true)
    assert.equal(badges.find((b) => b.id === 'flavor-archivist')?.unlocked, true)
    assert.equal(badges.find((b) => b.id === 'world-collector')?.unlocked, true)
    assert.equal(badges.find((b) => b.id === 'master-curator')?.unlocked, false)
    assert.equal(badges.find((b) => b.id === 'grand-encyclopedia')?.unlocked, false)
    assert.equal(badges.find((b) => b.id === 'sommelier-scholar')?.unlocked, true)

    const yearbook = formatArchiveSummaryText(sampleRecords, COFFEE_EXHIBITS.length, badges)
    assert.ok(yearbook.includes('8 / 154'))
    assert.ok(yearbook.includes('南洋滴漏旅人'))

    const calcShare = formatBrewCalcShareText(calculateBrewMetrics('iced-pourover', 16, 15, 'arabica'))
    assert.ok(calcShare.includes('日式急冷冰手冲'))
    assert.ok(calcShare.includes('144ml + 96g冰'))
  })

  it('formats shareable recipe text and time strings cleanly', () => {
    const yirga = COFFEE_EXHIBITS[0]
    const text = formatRecipeShareText(yirga, 1.5, 'bright')
    assert.ok(text.includes(yirga.name))
    assert.ok(text.includes('1.5 杯'))
    assert.ok(text.includes('更清爽花果'))
    assert.equal(formatSeconds(125), '02:05')
    assert.equal(formatSeconds(-5), '00:00')

    const dailyIdx = getDailyFeaturedIndex(COFFEE_EXHIBITS.length)
    assert.ok(dailyIdx >= 0 && dailyIdx < COFFEE_EXHIBITS.length)
  })

  it('toggles global sound mute state consistently', () => {
    assert.equal(isSoundMuted(), false)
    setSoundMuted(true)
    assert.equal(isSoundMuted(), true)
    setSoundMuted(false)
    assert.equal(isSoundMuted(), false)
  })
})

describe('Hash Routing, Quick Search & Archive Sanitization', () => {
  it('parses and builds museum deep-link hashes reliably', () => {
    assert.deepEqual(parseMuseumHash('', COFFEE_EXHIBITS), { view: 'curator' })
    assert.deepEqual(parseMuseumHash('#gallery', COFFEE_EXHIBITS), { view: 'gallery' })
    assert.deepEqual(parseMuseumHash('#exhibit/panama-geisha', COFFEE_EXHIBITS), {
      view: 'gallery',
      exhibitId: 'panama-geisha',
    })
    assert.deepEqual(parseMuseumHash('#exhibit/non-existent-id', COFFEE_EXHIBITS), {
      view: 'gallery',
    })
    assert.deepEqual(parseMuseumHash('#studio/yirgacheffe-v60', COFFEE_EXHIBITS), {
      view: 'studio',
      brewCoffeeId: 'yirgacheffe-v60',
    })
    assert.deepEqual(parseMuseumHash('#atlas/wheel', COFFEE_EXHIBITS), {
      view: 'atlas',
      atlasSection: 'wheel',
    })
    assert.deepEqual(parseMuseumHash('#atlas/unknown-tab', COFFEE_EXHIBITS), {
      view: 'atlas',
      atlasSection: 'map',
    })
    assert.deepEqual(parseMuseumHash('#unknown-route', COFFEE_EXHIBITS), { view: 'curator' })
    assert.deepEqual(parseMuseumHash('#exhibit/%E0%A4%A', COFFEE_EXHIBITS), { view: 'gallery' })

    assert.equal(
      buildMuseumHash({ view: 'gallery', exhibitId: 'panama-geisha' }),
      '#exhibit/panama-geisha'
    )
    assert.equal(
      buildMuseumHash({ view: 'studio', brewCoffeeId: 'yirgacheffe-v60' }),
      '#studio/yirgacheffe-v60'
    )
    assert.equal(
      buildMuseumHash({ view: 'atlas', atlasSection: 'troubleshoot' }),
      '#atlas/troubleshoot'
    )
    assert.equal(buildMuseumHash({ view: 'atlas', atlasSection: 'map' }), '#atlas')
  })

  it('searches exhibits and shortcuts accurately across Chinese, English, and exhibit numbers', () => {
    const empty = searchMuseumCatalog('', COFFEE_EXHIBITS)
    assert.equal(empty.exhibits.length, 6)
    assert.ok(empty.shortcuts.length >= 8)

    const byNo = searchMuseumCatalog('EXH-01', COFFEE_EXHIBITS)
    assert.equal(byNo.exhibits[0]?.exhibitNo, 'EXH-01')

    const byChinese = searchMuseumCatalog('艺伎', COFFEE_EXHIBITS)
    assert.ok(byChinese.exhibits.some((c) => c.id === 'panama-geisha'))

    const byEnglish = searchMuseumCatalog('Geisha', COFFEE_EXHIBITS)
    assert.ok(byEnglish.exhibits.some((c) => c.id === 'panama-geisha'))

    const byYunnanHoney = searchMuseumCatalog('云南 百花蜜', COFFEE_EXHIBITS)
    assert.equal(byYunnanHoney.exhibits[0]?.id, 'yunnan-puer-wildflower-honey')

    const byYunnanPuerHoney = searchMuseumCatalog('云南 普洱 百花蜜', COFFEE_EXHIBITS)
    assert.equal(byYunnanPuerHoney.exhibits[0]?.id, 'yunnan-puer-wildflower-honey')

    const byLightMedHoney = searchMuseumCatalog('浅中烘 蜜处理', COFFEE_EXHIBITS)
    assert.ok(byLightMedHoney.exhibits.some((c) => c.id === 'yunnan-puer-wildflower-honey'))

    assert.equal(
      searchMuseumCatalog('莫扎特', COFFEE_EXHIBITS).exhibits[0]?.id,
      'costa-rica-mozart-v60'
    )
    assert.equal(
      searchMuseumCatalog('大黄蜂', COFFEE_EXHIBITS).exhibits[0]?.id,
      'bumble-honey-orange-coffee'
    )
    assert.equal(
      searchMuseumCatalog('冰博克', COFFEE_EXHIBITS).exhibits[0]?.id,
      'eisbock-thick-milk-dirty'
    )
    assert.equal(
      searchMuseumCatalog('夏威夷 可纳', COFFEE_EXHIBITS).exhibits[0]?.id,
      'hawaii-kona-chemex'
    )
    assert.equal(
      searchMuseumCatalog('西贡 炼乳', COFFEE_EXHIBITS).exhibits[0]?.id,
      'saigon-ca-phe-sua-da'
    )
    assert.equal(
      searchMuseumCatalog('墨尔本 magic', COFFEE_EXHIBITS).exhibits[0]?.id,
      'melbourne-magic-coffee'
    )
    assert.equal(
      searchMuseumCatalog('越南壶', COFFEE_EXHIBITS, 20).exhibits.filter((c) => c.method === 'phin').length,
      10
    )
    assert.equal(
      searchMuseumCatalog('法式壶', COFFEE_EXHIBITS, 20).exhibits.filter((c) => c.method === 'frenchpress').length,
      6
    )
    assert.equal(
      searchMuseumCatalog('顺化海盐', COFFEE_EXHIBITS).exhibits[0]?.id,
      'hue-ca-phe-muoi-phin'
    )
    assert.equal(
      searchMuseumCatalog('椰奶冰沙', COFFEE_EXHIBITS).exhibits[0]?.id,
      'vietnam-coconut-smoothie-phin'
    )
    assert.equal(
      searchMuseumCatalog('焙茶', COFFEE_EXHIBITS).exhibits[0]?.id,
      'hojicha-espresso-latte'
    )
    assert.equal(
      searchMuseumCatalog('雪莉桶', COFFEE_EXHIBITS).exhibits[0]?.id,
      'honduras-sherry-cask-v60'
    )
    assert.equal(
      searchMuseumCatalog('阿里山', COFFEE_EXHIBITS).exhibits[0]?.id,
      'taiwan-alishan-geisha-v60'
    )
    assert.equal(
      searchMuseumCatalog('低因', COFFEE_EXHIBITS).exhibits[0]?.id,
      'colombia-huila-decaf-v60'
    )
    assert.equal(
      searchMuseumCatalog('黑芝麻', COFFEE_EXHIBITS).exhibits[0]?.id,
      'black-sesame-velvet-latte'
    )
    assert.equal(
      searchMuseumCatalog('氮气', COFFEE_EXHIBITS).exhibits[0]?.id,
      'nitro-velvet-cold-brew'
    )
    assert.equal(
      searchMuseumCatalog('咖啡冻', COFFEE_EXHIBITS).exhibits[0]?.id,
      'japanese-coffee-jelly-latte'
    )
    assert.equal(
      searchMuseumCatalog('古巴', COFFEE_EXHIBITS).exhibits[0]?.id,
      'cuban-cafecito-moka-espuma'
    )
    assert.ok(
      searchMuseumCatalog('酸奶', COFFEE_EXHIBITS).exhibits.some((c) => c.id === 'vietnam-yogurt-ca-phe-sua-chua')
    )

    // Zero-filter direct mug-brew search across everyday phrases & synonyms
    const filterlessHits = searchMuseumCatalog('免滤纸', COFFEE_EXHIBITS, 10)
    assert.equal(filterlessHits.exhibits.filter((c) => c.method === 'mug').length, 4)
    assert.ok(
      searchMuseumCatalog('不需要滤纸 杯子', COFFEE_EXHIBITS).exhibits.some(
        (c) => c.id === 'brazil-cerrado-mug-steep'
      )
    )
    assert.equal(
      searchMuseumCatalog('tubruk', COFFEE_EXHIBITS).exhibits[0]?.id,
      'java-kopi-tubruk-mug-brew'
    )

    // Shared multi-token + synonym query matcher used by Gallery & Archive search bars
    assert.equal(matchesCatalogQuery('埃塞俄比亚 艺伎 水洗 浅烘', '埃塞 瑰夏'), true)
    assert.equal(matchesCatalogQuery('马克杯免滤纸直冲 巴西喜拉朵', '不需要滤纸 巴西'), true)
    assert.equal(matchesCatalogQuery('耶加雪菲 V60 锥形手冲', '免滤纸 摩卡壶'), false)

    const byTool = searchMuseumCatalog('风味轮', COFFEE_EXHIBITS)
    assert.ok(byTool.shortcuts.some((s) => s.atlasSection === 'wheel'))

    const noMatch = searchMuseumCatalog('不存在的咖啡名称xyz', COFFEE_EXHIBITS)
    assert.equal(noMatch.exhibits.length, 0)
    assert.equal(noMatch.shortcuts.length, 0)
  })

  it('sanitizes corrupt or out-of-range imported archive records safely', () => {
    assert.equal(sanitizeImportedRecord(null, COFFEE_EXHIBITS), null)
    assert.equal(sanitizeImportedRecord({ recordId: '   ', coffeeId: 'yirgacheffe-v60' }, COFFEE_EXHIBITS), null)

    const sanitized = sanitizeImportedRecord(
      {
        recordId: 'imp-1',
        coffeeId: 'yirgacheffe-v60',
        rating: 99,
        servings: -3,
        doseGrams: -10,
        waterTempC: 999,
        brewedAt: 'not-a-date',
        tastePreset: 'invalid-preset',
        flavorProfile: {
          acidity: 140,
          sweetness: -20,
          body: Number.NaN,
          bitterness: 42.6,
          aroma: 88,
        },
      },
      COFFEE_EXHIBITS
    )

    assert.ok(sanitized)
    assert.equal(sanitized.rating, 5)
    assert.equal(sanitized.servings, 1)
    assert.equal(sanitized.doseGrams, 15)
    assert.equal(sanitized.waterTempC, 100)
    assert.equal(sanitized.tastePreset, undefined)
    assert.equal(sanitized.flavorProfile.acidity, 100)
    assert.equal(sanitized.flavorProfile.sweetness, 0)
    assert.equal(sanitized.flavorProfile.bitterness, 43)
    assert.ok(!Number.isNaN(Date.parse(sanitized.brewedAt)))
  })

  it('calculates all 9 brew categories, 3 bean caffeine factors, and valid Atlas label offsets', () => {
    assert.equal(BREW_CALC_PRESETS.length, 9)
    assert.equal(BEAN_CAFFEINE_OPTIONS.length, 3)

    // Zero-filter direct mug-steep accounts for grounds absorption + 15ml settled grounds reserve
    const mugCalc = calculateBrewMetrics('mug-steep', 15, 16, 'arabica')
    assert.equal(mugCalc.primaryMetricValue, '240 ml')
    assert.equal(mugCalc.secondaryMetricValue, '195 ml')
    assert.ok(mugCalc.styleBadge.includes('免滤纸'))

    for (const preset of BREW_CALC_PRESETS) {
      const out = calculateBrewMetrics(preset.id, preset.defaultDose, preset.defaultSecond, 'arabica')
      assert.ok(out.primaryMetricValue.length > 0)
      assert.ok(out.secondaryMetricValue.length > 0)
      assert.ok(out.estCaffeineMg > 0)
      assert.ok(out.dailyPct >= 0 && out.dailyPct <= 100)
    }

    // Japanese Iced Pourover splits 60% hot water + 40% ice
    const iced = calculateBrewMetrics('iced-pourover', 16, 15, 'arabica')
    assert.equal(iced.primaryMetricValue, '144ml + 96g冰')
    assert.equal(iced.secondaryMetricValue, '32 ml')

    // Milk coffee classifies cup style cleanly
    const magic = calculateBrewMetrics('milk-coffee', 18, 120, 'arabica')
    assert.ok(magic.styleBadge.includes('Magic'))
    const latte = calculateBrewMetrics('milk-coffee', 18, 200, 'arabica')
    assert.ok(latte.styleBadge.includes('拿铁'))

    // Bean species caffeine ordering: robusta-blend > arabica > decaf
    const arabica = calculateBrewMetrics('moka-phin', 16, 7.5, 'arabica')
    const robusta = calculateBrewMetrics('moka-phin', 16, 7.5, 'robusta-blend')
    const decaf = calculateBrewMetrics('moka-phin', 16, 7.5, 'decaf')
    assert.ok(robusta.estCaffeineMg > arabica.estCaffeineMg)
    assert.ok(arabica.estCaffeineMg > decaf.estCaffeineMg * 10)

    // All 16 Atlas origins have valid collision-free label placement metadata
    for (const origin of COFFEE_ORIGINS) {
      assert.equal(typeof origin.labelDx, 'number')
      assert.equal(typeof origin.labelDy, 'number')
      assert.ok(['start', 'middle', 'end'].includes(origin.labelAnchor))
    }
  })

  it('finds similar exhibits, supports equipment scoring, reports total search hits, and detects cold-drink postcards', () => {
    const geisha = COFFEE_EXHIBITS.find((c) => c.id === 'panama-geisha')!
    const similar = findSimilarExhibits(geisha, COFFEE_EXHIBITS, 3)
    assert.equal(similar.length, 3)
    assert.ok(similar.every((s) => s.coffee.id !== geisha.id))
    assert.ok(similar[0].similarity >= similar[1].similarity)
    assert.ok(similar[1].similarity >= similar[2].similarity)
    assert.ok(similar[0].similarity >= 80 && similar[0].similarity <= 99)

    // Equipment preference boosts matching equipment cleanly
    const phinDrink = COFFEE_EXHIBITS.find((c) => c.id === 'hanoi-egg-coffee')!
    const v60Drink = COFFEE_EXHIBITS.find((c) => c.id === 'yirgacheffe-v60')!
    const phinPref = {
      style: 'all' as const,
      temperature: 'all' as const,
      equipment: 'phin' as const,
      acidity: 35,
      sweetness: 88,
      body: 85,
      bitterness: 55,
      selectedMoods: [],
    }
    assert.ok(scoreExhibitMatch(phinDrink, phinPref) > scoreExhibitMatch(v60Drink, phinPref) + 20)

    // Search reports accurate totalExhibits even when limit slices output
    const pourSearch = searchMuseumCatalog('手冲', COFFEE_EXHIBITS, 6)
    assert.equal(pourSearch.exhibits.length, 6)
    assert.ok(pourSearch.totalExhibits >= 38)

    // Cold-drink postcard detection handles high-temp espresso iced drinks & explicit temperature
    assert.equal(
      isColdBrewRecord({
        temperature: '冷饮',
        waterTempC: 93,
        coffeeName: '西西里青柠冰美式',
        methodLabel: '意式浓缩 + 冰块',
      }),
      true
    )
    assert.equal(
      isColdBrewRecord({
        waterTempC: 92,
        coffeeName: '昭和手工咖啡冻冰拿铁',
        methodLabel: '意式冷萃分层',
      }),
      true
    )
    assert.equal(
      isColdBrewRecord({
        temperature: '热饮',
        waterTempC: 92,
        coffeeName: '埃塞耶加雪菲 V60',
        methodLabel: 'V60 手冲',
      }),
      false
    )

    // Sanitized legacy record infers temperature from catalog
    const importedIced = sanitizeImportedRecord(
      { recordId: 'imp-cold-1', coffeeId: 'sicilian-lemon-americano' },
      COFFEE_EXHIBITS
    )
    assert.equal(importedIced?.temperature, '冷饮')
  })

  it('translates all 150 exhibits and brewing steps into beginner-friendly household guides', () => {
    // Household dose conversions
    assert.equal(formatHouseholdDose(15), '约 1.5 平勺咖啡粉')
    assert.equal(formatHouseholdDose(20), '约 2 平勺咖啡粉')
    assert.equal(formatHouseholdDose(2), '约 0.5 平勺咖啡粉')

    // Household volume brackets
    assert.equal(formatHouseholdVolume(0), '无需加水')
    assert.ok(formatHouseholdVolume(35).includes('汤匙'))
    assert.ok(formatHouseholdVolume(150).includes('半杯'))
    assert.ok(formatHouseholdVolume(240).includes('八分满'))
    assert.ok(formatHouseholdVolume(500).includes('2 杯'))

    // Everyday water temperature & grind analogies
    assert.ok(formatTempEveryday(4).includes('冷水'))
    assert.ok(formatTempEveryday(85).includes('2 分钟'))
    assert.ok(formatTempEveryday(88).includes('1 分钟'))
    assert.ok(formatTempEveryday(92).includes('30 秒'))
    assert.ok(formatTempEveryday(96).includes('10 秒'))

    assert.ok(formatGrindEveryday(2).includes('面粉'))
    assert.ok(formatGrindEveryday(5).includes('白砂糖'))
    assert.ok(formatGrindEveryday(9).includes('黑胡椒'))

    // Method-aware preparation checklist labels never tell zero-filter mug brewers to prepare filter paper
    assert.ok(getPrepEquipmentCheckLabel('mug', true).includes('无需滤纸'))
    assert.ok(getPrepEquipmentCheckLabel('mug', false).includes('免滤纸'))
    assert.ok(getPrepEquipmentCheckLabel('v60', true).includes('滤纸'))

    // Every single one of the 150 exhibits & all their steps produce valid beginner cues
    for (const coffee of COFFEE_EXHIBITS) {
      const scaled = scaleRecipe(coffee, 1, 'standard')
      const summary = buildBeginnerRecipeSummary(coffee, scaled)
      assert.ok(summary.spoonText.includes('平勺'), `Missing spoonText for ${coffee.id}`)
      assert.ok(summary.waterText.length > 0, `Missing waterText for ${coffee.id}`)
      assert.ok(summary.tempText.length > 0, `Missing tempText for ${coffee.id}`)
      assert.ok(summary.grindText.length > 0, `Missing grindText for ${coffee.id}`)
      assert.ok(summary.zeroScaleTip.length >= 10, `Missing zeroScaleTip for ${coffee.id}`)

      let prevTarget = 0
      for (const step of coffee.steps) {
        const curTarget = scaled.scaleTarget(step.targetWaterMl)
        const cue = buildBeginnerStepCue(coffee, step, curTarget, prevTarget)
        assert.ok(cue.badge.length > 0, `Missing badge on ${coffee.id}/${step.id}`)
        assert.ok(cue.headline.length > 0, `Missing headline on ${coffee.id}/${step.id}`)
        assert.ok(cue.paceTip.length > 0, `Missing paceTip on ${coffee.id}/${step.id}`)
        if (typeof curTarget === 'number' && curTarget > prevTarget && step.phase === 'pour') {
          assert.ok(cue.deltaWaterText?.includes(`${curTarget - prevTarget} ml`))
        }
        if (typeof curTarget === 'number') {
          prevTarget = curTarget
        }
      }
    }
  })

  it('exports RFC-4180 UTF-8 BOM CSV for archive records and searches by difficulty & temperature', () => {
    const sample = sanitizeImportedRecord(
      {
        recordId: 'csv-1',
        catalogNumber: '#2026-001',
        coffeeId: 'yunnan-puer-wildflower-honey',
        rating: 5,
        tastingNote: '花香浓郁, "野蜜甜感"\n顺口回甘',
      },
      COFFEE_EXHIBITS
    )!
    const csv = formatArchiveCsv([sample])
    assert.ok(csv.startsWith('\uFEFF馆藏编号,展品号,咖啡名称'))
    assert.ok(csv.includes('"#2026-001"') || csv.includes('#2026-001'))
    assert.ok(csv.includes('"花香浓郁, ""野蜜甜感""\n顺口回甘"'))

    // Formula-injection guard on user-authored tasting notes starting with =, +, -, @
    const formulaRec = sanitizeImportedRecord(
      {
        recordId: 'csv-formula',
        coffeeId: 'yirgacheffe-v60',
        tastingNote: '=SUM(A1:A2)',
      },
      COFFEE_EXHIBITS
    )!
    const formulaCsv = formatArchiveCsv([formulaRec])
    assert.ok(formulaCsv.includes("'=SUM(A1:A2)"))

    // Difficulty & temperature search in QuickFinder
    const beginnerHits = searchMuseumCatalog('新手', COFFEE_EXHIBITS, 20)
    assert.ok(beginnerHits.totalExhibits >= 30)
    assert.ok(beginnerHits.exhibits.some((c) => c.recipe.difficulty === '新手友好'))

    const zeroFailHits = searchMuseumCatalog('零失败', COFFEE_EXHIBITS, 12)
    assert.ok(zeroFailHits.exhibits.length >= 1)

    const coldPhinHits = searchMuseumCatalog('冷饮 越南壶', COFFEE_EXHIBITS, 12)
    assert.ok(coldPhinHits.exhibits.length >= 1)
    assert.ok(coldPhinHits.exhibits.every((c) => c.method === 'phin'))
  })

  it('computes background-safe wall-clock remaining seconds accurately and handles haptics safely', () => {
    const t0 = 1_700_000_000_000
    const deadline = t0 + 90_000
    assert.equal(computeRemainingFromDeadline(deadline, t0), 90)
    assert.equal(computeRemainingFromDeadline(deadline, t0 + 250), 90)
    assert.equal(computeRemainingFromDeadline(deadline, t0 + 1_000), 89)
    // Simulate mobile browser backgrounded for 42.3 seconds
    assert.equal(computeRemainingFromDeadline(deadline, t0 + 42_300), 48)
    // Past deadline floors cleanly to 0
    assert.equal(computeRemainingFromDeadline(deadline, deadline), 0)
    assert.equal(computeRemainingFromDeadline(deadline, deadline + 15_000), 0)
    assert.equal(computeRemainingFromDeadline(Number.NaN, t0), 0)

    // Safe no-op in headless/Node environments without navigator.vibrate
    assert.doesNotThrow(() => {
      triggerHaptic('tick')
      triggerHaptic('step')
      triggerHaptic('complete')
    })
  })

  it('steps smoothly through gallery exhibit pools with wrap-around navigation', () => {
    const sample = COFFEE_EXHIBITS.slice(0, 3)
    const nextFromFirst = getAdjacentExhibit(sample, sample[0].id, 1)
    assert.equal(nextFromFirst.exhibit?.id, sample[1].id)
    assert.equal(nextFromFirst.index, 1)
    assert.equal(nextFromFirst.total, 3)

    const prevFromFirst = getAdjacentExhibit(sample, sample[0].id, -1)
    assert.equal(prevFromFirst.exhibit?.id, sample[2].id)
    assert.equal(prevFromFirst.index, 2)

    const nextFromLast = getAdjacentExhibit(sample, sample[2].id, 1)
    assert.equal(nextFromLast.exhibit?.id, sample[0].id)
    assert.equal(nextFromLast.index, 0)

    const missing = getAdjacentExhibit(sample, 'missing-id', 1)
    assert.equal(missing.exhibit?.id, sample[0].id)
    assert.equal(missing.index, 0)

    const empty = getAdjacentExhibit([], 'any', 1)
    assert.equal(empty.exhibit, null)
    assert.equal(empty.total, 0)

    // Reference-counted modal scroll lock safely no-ops in Node without document
    assert.doesNotThrow(() => {
      const release = acquireModalScrollLock()
      release()
      release()
    })
  })

  it('hydrates full 154-exhibit catalog and extras cleanly via catalogLoader', async () => {
    assert.equal(TOTAL_CATALOG_COUNT, 154)
    assert.equal(CORE_COFFEE_EXHIBITS.length, 61)
    const coreMethods = new Set(CORE_COFFEE_EXHIBITS.map((c) => c.method))
    assert.equal(coreMethods.size, 15)

    const full = await loadFullCoffeeCatalog()
    assert.equal(full.length, 154)
    assert.equal(getCachedFullCatalog().length, 154)
    assert.equal(full[0].id, COFFEE_EXHIBITS[0].id)
    assert.equal(full[153].id, COFFEE_EXHIBITS[153].id)

    const extras = await loadExhibitExtras()
    assert.equal(Object.keys(extras).length, 154)
  })

  it('guards calculator and beginner household conversions against NaN/Infinity inputs', () => {
    const nanCalc = calculateBrewMetrics('pourover', Number.NaN, Number.POSITIVE_INFINITY, 'arabica')
    assert.equal(nanCalc.clampedDose, 15)
    assert.equal(nanCalc.clampedSecond, 15)
    assert.ok(Number.isFinite(nanCalc.estCaffeineMg) && nanCalc.estCaffeineMg > 0)
    assert.ok(Number.isFinite(nanCalc.dailyPct) && nanCalc.dailyPct <= 100)

    const negCalc = calculateBrewMetrics('espresso', -50, -3, 'decaf')
    assert.equal(negCalc.clampedDose, 14)
    assert.equal(negCalc.clampedSecond, 1.5)
    assert.ok(negCalc.estCaffeineMg >= 1)

    assert.equal(formatHouseholdDose(Number.NaN), '约 1 平勺咖啡粉')
    assert.equal(formatHouseholdDose(-10), '约 1 平勺咖啡粉')
    assert.equal(formatHouseholdVolume(Number.NaN), '无需加水')
    assert.equal(formatHouseholdVolume(Number.POSITIVE_INFINITY), '无需加水')
    assert.ok(formatTempEveryday(Number.NaN).includes('30 秒'))
    assert.ok(formatGrindEveryday(Number.NaN).includes('白砂糖'))

    // Verify O(1) equipment lookup consistency across all 14 methods
    for (const group of EQUIPMENT_FILTER_GROUPS) {
      for (const method of group.methods) {
        assert.equal(getEquipmentGroupForMethod(method).id, group.id)
        assert.equal(matchesEquipmentFilter({ method }, group.id), true)
        assert.equal(matchesEquipmentFilter({ method }, 'all'), true)
      }
    }

    // Platform utility NaN/Infinity & zero-limit guards
    assert.equal(formatSeconds(Number.NaN), '00:00')
    assert.equal(formatSeconds(Number.POSITIVE_INFINITY), '00:00')
    const safeScaled = scaleRecipe(COFFEE_EXHIBITS[0], Number.NaN, 'standard')
    assert.equal(safeScaled.doseGrams, COFFEE_EXHIBITS[0].recipe.doseGrams)
    assert.equal(safeScaled.waterMl, COFFEE_EXHIBITS[0].recipe.waterMl)
    assert.deepEqual(findSimilarExhibits(COFFEE_EXHIBITS[0], COFFEE_EXHIBITS, 0), [])
  })
})






describe('v7.0 Shared Catalog Index & Blind Tasting', () => {
  it('builds one memoized catalog index with consistent counts, id map and category grouping', () => {
    const index = getCatalogIndex(COFFEE_EXHIBITS)
    assert.equal(index.exhibits.length, 154)
    assert.equal(index.indexed.length, 154)
    assert.equal(index.byId.size, 154)
    assert.equal(index.categoryCounts.全部, 154)
    assert.equal(
      index.categoryCounts.手冲黑咖 +
        index.categoryCounts.意式奶咖 +
        index.categoryCounts.冰爽特调 +
        index.categoryCounts.复古器具,
      154
    )

    // Equipment counts partition every exhibit exactly once
    const equipmentTotal = Object.entries(index.equipmentCounts)
      .filter(([id]) => id !== 'all')
      .reduce((sum, [, count]) => sum + count, 0)
    assert.equal(equipmentTotal, 154)
    assert.equal(index.equipmentCounts.all, 154)

    // Grouped catalog covers all 154 exhibits across the 4 drink categories
    assert.equal(index.grouped.length, 4)
    assert.equal(
      index.grouped.reduce((sum, group) => sum + group.items.length, 0),
      154
    )
    for (const group of index.grouped) {
      assert.ok(group.items.every((item) => item.category === group.label))
    }

    // Search haystack is a lowercased superset of the gallery search fields
    const sample = index.indexed[0]
    assert.ok(sample.haystack.includes(sample.coffee.name.toLowerCase()))
    assert.ok(sample.haystack.includes(sample.coffee.exhibitNo.toLowerCase()))
    assert.equal(sample.equipGroup.id, getEquipmentGroupForMethod(sample.coffee.method).id)

    // Memoized per catalog array identity
    assert.equal(getCatalogIndex(COFFEE_EXHIBITS), index)
    assert.equal(getExhibitById(COFFEE_EXHIBITS, 'panama-geisha')?.id, 'panama-geisha')
    assert.equal(getExhibitById(COFFEE_EXHIBITS, 'nope'), undefined)
  })

  it('generates valid, deterministic blind-tasting rounds with spread-out distractors', () => {
    assert.equal(createBlindRound([]), null)
    assert.equal(createBlindRound(COFFEE_EXHIBITS.slice(0, 3)), null)

    const round = createBlindRound(COFFEE_EXHIBITS)
    assert.ok(round)
    assert.equal(round.options.length, BLIND_OPTION_COUNT)
    assert.equal(new Set(round.options.map((c) => c.id)).size, BLIND_OPTION_COUNT)
    assert.equal(round.options.filter((c) => c.id === round.answer.id).length, 1)

    // Deterministic when the RNG is injected
    const fixed = () => 0.42
    const a = createBlindRound(COFFEE_EXHIBITS, fixed)
    const b = createBlindRound(COFFEE_EXHIBITS, fixed)
    assert.ok(a && b)
    assert.equal(a.answer.id, b.answer.id)
    assert.deepEqual(
      a.options.map((c) => c.id),
      b.options.map((c) => c.id)
    )

    // Distractors must not all be near-identical to the answer
    const distractorDistances = round.options
      .filter((c) => c.id !== round.answer.id)
      .map((c) => flavorDistance(round.answer.flavorProfile, c.flavorProfile))
    const spread = Math.max(...distractorDistances) - Math.min(...distractorDistances)
    assert.ok(spread > 3, `Expected distractors to span a flavor range, got spread ${spread}`)

    // Extreme RNG values stay in range
    const edgeLow = createBlindRound(COFFEE_EXHIBITS, () => 0)
    const edgeHigh = createBlindRound(COFFEE_EXHIBITS, () => 0.999999)
    assert.ok(edgeLow && edgeHigh)
    assert.equal(edgeLow.options.length, BLIND_OPTION_COUNT)
    assert.equal(edgeHigh.options.length, BLIND_OPTION_COUNT)

    assert.ok(getBlindHint(round.answer).includes(round.answer.roast))
    assert.equal(getBlindRankLabel(0), '等待你的第一杯盲测')
    assert.equal(getBlindRankLabel(12), '传奇盲品宗师')
    assert.notEqual(getBlindRankLabel(1), getBlindRankLabel(0))

    // Anti-repeat excludeIds avoids dealing the same exhibit back-to-back
    const excluded = new Set([round.answer.id])
    const noRepeat = createBlindRound(COFFEE_EXHIBITS, fixed, excluded)
    assert.ok(noRepeat)
    assert.notEqual(noRepeat.answer.id, round.answer.id)

    // Falls back gracefully when excludeIds covers the entire pool
    const smallPool = COFFEE_EXHIBITS.slice(0, 4)
    const allExcluded = new Set(smallPool.map((c) => c.id))
    const fallbackRound = createBlindRound(smallPool, fixed, allExcluded)
    assert.ok(fallbackRound)
    assert.equal(fallbackRound.options.length, BLIND_OPTION_COUNT)
  })

  it('includes 35 unique trivia questions and 9 valid troubleshoot cases', () => {
    assert.ok(COFFEE_TRIVIA_QUESTIONS.length >= 35)
    const qIds = new Set(COFFEE_TRIVIA_QUESTIONS.map((q) => q.id))
    assert.equal(qIds.size, COFFEE_TRIVIA_QUESTIONS.length)

    assert.ok(BREW_TROUBLESHOOT_CASES.length >= 9)
    const caseIds = new Set(BREW_TROUBLESHOOT_CASES.map((c) => c.id))
    assert.equal(caseIds.size, BREW_TROUBLESHOOT_CASES.length)
  })

  it('routes and searches the new blind-tasting atlas section', () => {
    assert.deepEqual(parseMuseumHash('#atlas/blind', COFFEE_EXHIBITS), {
      view: 'atlas',
      atlasSection: 'blind',
    })
    assert.equal(buildMuseumHash({ view: 'atlas', atlasSection: 'blind' }), '#atlas/blind')

    const blindHits = searchMuseumCatalog('盲品', COFFEE_EXHIBITS)
    assert.ok(blindHits.shortcuts.some((s) => s.atlasSection === 'blind'))
  })
})
