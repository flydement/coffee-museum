import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { COFFEE_ORIGINS } from '../src/data/atlas.ts'
import { COFFEE_EXHIBITS } from '../src/data/coffees.ts'
import { NEW_ARRIVAL_SEEDS } from '../src/data/newArrivals.ts'
import { parseBackup, serializeBackup } from '../src/utils/backup.ts'
import { countNewArrivals, isNewArrival } from '../src/utils/catalogIndex.ts'
import {
  clampTuning,
  describeTuning,
  isNeutralTuning,
  NEUTRAL_TUNING,
  sanitizeTunings,
  setTuning,
  tuneFromFeedback,
} from '../src/utils/dialIn.ts'
import { EMPTY_GEAR, matchesMyGear, sanitizeGear } from '../src/utils/equipment.ts'
import { formatRecipeShareText, scaleRecipe } from '../src/utils/platform.ts'
import { scaleSteps } from '../src/utils/recipeText.ts'

const byId = new Map(COFFEE_EXHIBITS.map((c) => [c.id, c]))
const get = (id: string) => {
  const coffee = byId.get(id)
  assert.ok(coffee, id)
  return coffee
}
const yirga = get('yirgacheffe-v60')

describe('v7.2 new arrivals', () => {
  it('numbers the catalog without gaps and flags exactly the new round', () => {
    const numbers = COFFEE_EXHIBITS.map((c) => Number(c.exhibitNo.slice(4))).sort((a, b) => a - b)
    assert.deepEqual(numbers, Array.from({ length: COFFEE_EXHIBITS.length }, (_, i) => i + 1))
    assert.deepEqual(
      COFFEE_EXHIBITS.filter(isNewArrival).map((c) => c.id),
      NEW_ARRIVAL_SEEDS.map((s) => s.id)
    )
    assert.equal(countNewArrivals(COFFEE_EXHIBITS.length), NEW_ARRIVAL_SEEDS.length)
  })

  it('ends every new brew on a finish step that reaches the stated volume', () => {
    for (const seed of NEW_ARRIVAL_SEEDS) {
      const coffee = get(seed.id)
      assert.equal(coffee.steps.at(-1)?.phase, 'finish', seed.id)
      const reached = Math.max(...coffee.steps.map((s) => s.targetWaterMl ?? 0))
      assert.ok(reached >= seed.waterMl, `${seed.id}: ${reached} < ${seed.waterMl}`)
      const inAtlas = COFFEE_ORIGINS.some((o) =>
        o.matchKeywords.some((k) => coffee.origin.includes(k))
      )
      assert.ok(inAtlas, `${seed.id} is missing from the atlas`)
    }
  })

  it('ships every image the carousel and service worker reference', () => {
    for (const file of ['src/components/ExhibitionCarousel.tsx', 'public/sw.js', 'index.html']) {
      for (const [, name] of readFileSync(file, 'utf8').matchAll(/\.\/images\/([\w-]+\.\w+)/g)) {
        assert.ok(existsSync(`public/images/${name}`), `${file} -> ${name}`)
      }
    }
  })
})

describe('v7.2 my recipe', () => {
  it('leaves the museum recipe untouched when nothing is tuned', () => {
    for (const coffee of COFFEE_EXHIBITS) {
      const standard = scaleRecipe(coffee, 1, 'standard')
      assert.equal(scaleSteps(coffee, standard), coffee.steps, coffee.id)
      const { doseGrams, waterMl } = scaleRecipe(coffee, 1, 'standard', NEUTRAL_TUNING)
      assert.deepEqual([doseGrams, waterMl], [standard.doseGrams, standard.waterMl])
    }
  })

  it('applies offsets per cup and keeps the last step on the final volume', () => {
    const tuning = { doseDelta: 1, waterDelta: 20, tempDelta: -2, grindDelta: 1 }
    const one = scaleRecipe(yirga, 1, 'standard', tuning)
    const two = scaleRecipe(yirga, 2, 'standard', tuning)
    assert.equal(one.doseGrams, yirga.recipe.doseGrams + 1)
    assert.equal(one.waterMl, yirga.recipe.waterMl + 20)
    assert.equal(one.waterTempC, yirga.recipe.waterTempC - 2)
    assert.equal(two.doseGrams, one.doseGrams * 2)
    assert.equal(two.waterMl, one.waterMl * 2)
    assert.equal(one.scaleTarget(yirga.recipe.waterMl), one.waterMl)
    const text = formatRecipeShareText(yirga, 1, 'standard', tuning)
    assert.ok(text.includes('我的配方') && text.includes('研磨调粗 1 格'))
  })

  it('rewrites step amounts together with the scale', () => {
    const coffee = get('kenya-dark-nel-cassis')
    const scaled = scaleRecipe(coffee, 2, 'standard')
    const steps = scaleSteps(coffee, scaled)
    assert.ok(steps[0].title.includes(`${scaled.doseGrams}g`))
    assert.ok(steps.at(-1)?.title.includes(`${scaled.waterMl}ml`))
    assert.deepEqual(
      steps.map((s) => [s.id, s.durationSec, s.targetWaterMl]),
      coffee.steps.map((s) => [s.id, s.durationSec, s.targetWaterMl])
    )
  })

  it('suggests one small change in the right direction', () => {
    const sour = tuneFromFeedback(yirga, NEUTRAL_TUNING, 'sour').tuning
    assert.deepEqual([sour.grindDelta, sour.tempDelta], [-1, 1])
    const bitter = tuneFromFeedback(yirga, NEUTRAL_TUNING, 'bitter').tuning
    assert.deepEqual([bitter.grindDelta, bitter.tempDelta], [1, -1])
    assert.ok(tuneFromFeedback(yirga, NEUTRAL_TUNING, 'weak').tuning.doseDelta > 0)
    assert.ok(tuneFromFeedback(yirga, NEUTRAL_TUNING, 'strong').tuning.doseDelta < 0)
    assert.ok(isNeutralTuning(tuneFromFeedback(yirga, NEUTRAL_TUNING, 'perfect').tuning))
    const cold = tuneFromFeedback(get('ethiopia-natural-ice-drip'), NEUTRAL_TUNING, 'sour').tuning
    assert.equal(cold.tempDelta, 0)
  })

  it('stays within safe limits and drops junk from storage', () => {
    const wild = { doseDelta: 99, waterDelta: -9999, tempDelta: 50, grindDelta: -50 }
    for (const coffee of COFFEE_EXHIBITS) {
      const scaled = scaleRecipe(coffee, 1, 'standard', wild)
      assert.ok(scaled.doseGrams <= coffee.recipe.doseGrams * 1.31, coffee.id)
      assert.ok(scaled.waterMl >= coffee.recipe.waterMl * 0.69, coffee.id)
      assert.ok(scaled.waterTempC <= 98, coffee.id)
    }
    assert.equal(clampTuning(yirga, wild).grindDelta, -5)
    assert.deepEqual(sanitizeTunings({ a: NEUTRAL_TUNING, b: 'x', c: { grindDelta: 1, doseDelta: null } }), {
      c: { ...NEUTRAL_TUNING, grindDelta: 1 },
    })
    assert.deepEqual(sanitizeTunings([1]), {})
    assert.deepEqual(setTuning({ a: { ...NEUTRAL_TUNING, tempDelta: 1 } }, 'a', NEUTRAL_TUNING), {})
    assert.equal(describeTuning({ ...NEUTRAL_TUNING, doseDelta: 0.5, tempDelta: -1 }), '粉 +0.5g · 水温 −1°C')
  })
})

describe('v7.2 my gear', () => {
  it('limits exhibits only when switched on with at least one brewer', () => {
    const mugOnly = sanitizeGear({ owned: ['mug', 'nope', 'mug'], only: true })
    assert.deepEqual(mugOnly, { owned: ['mug'], only: true })
    const brewable = COFFEE_EXHIBITS.filter((c) => matchesMyGear(c, mugOnly))
    assert.ok(brewable.length > 0 && brewable.every((c) => c.method === 'mug'))
    assert.ok(COFFEE_EXHIBITS.every((c) => matchesMyGear(c, { ...mugOnly, only: false })))
    assert.deepEqual(sanitizeGear({ owned: [], only: true }), EMPTY_GEAR)
    assert.deepEqual(sanitizeGear(null), EMPTY_GEAR)
  })

  it('reads v7.1 backups that have no recipes or gear', () => {
    const v71 = JSON.parse(
      serializeBackup({
        records: [],
        beans: [],
        wishlist: ['yirgacheffe-v60'],
        tunings: {},
        gear: EMPTY_GEAR,
        bestQuizScore: 0,
        bestBlindStreak: 0,
      })
    )
    delete v71.tunings
    delete v71.gear
    const parsed = parseBackup(JSON.stringify(v71), COFFEE_EXHIBITS)
    assert.deepEqual(parsed?.tunings, {})
    assert.deepEqual(parsed?.gear, EMPTY_GEAR)
  })
})
