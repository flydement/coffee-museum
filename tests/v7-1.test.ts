import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { COFFEE_EXHIBITS } from '../src/data/coffees.ts'
import type { CoffeeBean, SavedBrewRecord } from '../src/types/coffee.ts'
import {
  formatArchiveCsv,
  getNextCatalogSeq,
  sanitizeImportedRecord,
} from '../src/utils/archive.ts'
import { parseBackup, serializeBackup } from '../src/utils/backup.ts'
import { advanceBrewClock } from '../src/utils/brewClock.ts'
import { buildBrewJournal, estimateRecordCaffeineMg } from '../src/utils/brewJournal.ts'
import {
  computeBeanStocks,
  getAdjustmentForRemaining,
  getBeanFreshness,
  recommendExhibitsForBean,
  sanitizeBean,
} from '../src/utils/cellar.ts'
import { daysBetween, parseDateKey, toDateKey } from '../src/utils/localDate.ts'
import { APP_SEMVER, APP_VERSION } from '../src/utils/version.ts'

const byId = new Map(COFFEE_EXHIBITS.map((c) => [c.id, c]))

function makeRecord(overrides: Partial<SavedBrewRecord>): SavedBrewRecord {
  const base = sanitizeImportedRecord(
    { recordId: 'r', coffeeId: 'yirgacheffe-v60', ...overrides },
    COFFEE_EXHIBITS
  )
  assert.ok(base)
  return base
}

function makeBean(overrides: Partial<CoffeeBean> = {}): CoffeeBean {
  return {
    id: 'bean-1',
    name: '耶加雪菲 水洗',
    origin: '埃塞俄比亚',
    roast: '浅烘',
    roastDate: '2026-12-01',
    initialGrams: 200,
    adjustGrams: 0,
    caffeineType: 'arabica',
    createdAt: '2026-12-02T00:00:00.000Z',
    ...overrides,
  }
}

describe('Brew clock', () => {
  const steps = [0, 30, 40, 0, 20].map((durationSec) => ({ durationSec }))

  it('chains deadlines so background time spanning several steps is not lost', () => {
    // Step 1 ended at t=1000; 25s later we are 25s into the 40s step 2
    assert.deepEqual(advanceBrewClock(steps, 1, 1000, 26_000), {
      status: 'running',
      stepIndex: 2,
      remainingSec: 15,
      deadlineMs: 41_000,
    })
  })

  it('stops at manual steps and completes after the last one', () => {
    assert.equal(advanceBrewClock(steps, 1, 1000, 9_999_000).status, 'manual')
    assert.equal(advanceBrewClock(steps, 1, 1000, 9_999_000).stepIndex, 3)
    const done = advanceBrewClock(steps, 4, 1000, 1000)
    assert.equal(done.status, 'complete')
    assert.equal(done.deadlineMs, null)
  })

  it('leaves an unexpired step untouched', () => {
    const clock = advanceBrewClock(steps, 1, 5000, 1000)
    assert.equal(clock.stepIndex, 1)
    assert.equal(clock.remainingSec, 4)
  })
})

describe('Bean cellar', () => {
  it('walks through freshness stages by roast level', () => {
    const stageOn = (key: string, roast: CoffeeBean['roast'] = '浅烘') =>
      getBeanFreshness(makeBean({ roast }), parseDateKey(key)!)?.stage
    assert.equal(stageOn('2026-12-01'), 'resting')
    assert.equal(stageOn('2026-12-10'), 'resting')
    assert.equal(stageOn('2026-12-11'), 'peak')
    assert.equal(stageOn('2026-12-05', '深烘'), 'peak')
    assert.equal(stageOn('2027-01-16'), 'fading')
    assert.equal(stageOn('2027-03-01'), 'stale')
    assert.equal(getBeanFreshness(makeBean({ roastDate: 'oops' })), null)
  })

  it('derives stock from linked records and supports recalibration', () => {
    const bean = makeBean()
    const records = [
      makeRecord({ recordId: 'a', doseGrams: 15.3, beanId: bean.id }),
      makeRecord({ recordId: 'b', doseGrams: 20, beanId: bean.id }),
      makeRecord({ recordId: 'c', doseGrams: 99 }),
    ]
    const [stock] = computeBeanStocks([bean], records)
    assert.equal(stock.remainingGrams, 164.7)
    assert.equal(stock.brewCount, 2)
    assert.equal(stock.cupsLeft, 10)

    const adjusted = { ...bean, adjustGrams: getAdjustmentForRemaining(stock, 120) }
    assert.equal(computeBeanStocks([adjusted], records)[0].remainingGrams, 120)
    // Deleting a record returns its beans; stock never goes negative
    assert.equal(computeBeanStocks([adjusted], records.slice(1))[0].remainingGrams, 135.3)
    assert.equal(computeBeanStocks([makeBean({ initialGrams: 10 })], records)[0].remainingGrams, 0)
  })

  it('recommends exhibits close in roast and origin', () => {
    const picks = recommendExhibitsForBean(makeBean(), COFFEE_EXHIBITS)
    assert.equal(picks.length, 3)
    assert.ok(picks.every((c) => /埃塞|耶加/.test(`${c.name}${c.origin}`)))
    const dark = recommendExhibitsForBean(
      makeBean({ name: '自家拼配', origin: '', roast: '深烘' }),
      COFFEE_EXHIBITS
    )
    assert.ok(dark.every((c) => c.roast === '深烘'))
  })

  it('rejects unusable beans and repairs partial ones', () => {
    assert.equal(sanitizeBean(null), null)
    assert.equal(sanitizeBean({ ...makeBean(), initialGrams: 0 }), null)
    assert.equal(sanitizeBean({ ...makeBean(), name: ' ' }), null)
    const repaired = sanitizeBean({ id: 'x', name: 'X', initialGrams: 1e9, roastDate: '2026-02-31' })
    assert.equal(repaired?.initialGrams, 5000)
    assert.equal(repaired?.roast, '中烘')
    assert.ok(parseDateKey(repaired!.roastDate))
  })
})

describe('Brew journal', () => {
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour).toISOString()
  const now = new Date(2026, 11, 29, 20)

  it('estimates caffeine by dose, method and bean type', () => {
    const v60 = makeRecord({ doseGrams: 15 })
    const coffee = byId.get('yirgacheffe-v60')
    assert.equal(estimateRecordCaffeineMg(v60, coffee), 138)
    assert.ok(estimateRecordCaffeineMg(v60, coffee, makeBean({ caffeineType: 'decaf' })) < 10)
    const decaf = byId.get('colombia-huila-decaf-v60')
    assert.ok(decaf)
    assert.ok(estimateRecordCaffeineMg(makeRecord({ doseGrams: 15 }), decaf) < 10)
  })

  it('halves residual caffeine every five hours', () => {
    const journal = buildBrewJournal(
      [makeRecord({ doseGrams: 15, brewedAt: at(29, 15) })],
      byId,
      [],
      now
    )
    assert.equal(journal.todayMg, 138)
    assert.equal(journal.residualNowMg, 69)
    assert.ok(journal.residualBedtimeMg! < 69 && journal.residualBedtimeMg! > 40)
    const late = buildBrewJournal([], byId, [], new Date(2026, 11, 29, 23, 30))
    assert.equal(late.residualBedtimeMg, null)
  })

  it('tracks streaks across days and keeps yesterday alive', () => {
    const days = [20, 21, 22, 23, 27, 28, 28]
    const records = days.map((d, i) => makeRecord({ recordId: `d${i}`, brewedAt: at(d, 9) }))
    const journal = buildBrewJournal(records, byId, [], now)
    assert.equal(journal.currentStreak, 2)
    assert.equal(journal.longestStreak, 4)
    assert.equal(journal.activeDays, 6)
    const later = buildBrewJournal(records, byId, [], new Date(2026, 11, 30, 9))
    assert.equal(later.currentStreak, 0)
  })

  it('lays out Monday-first weeks ending with the current one', () => {
    const { weeks } = buildBrewJournal(
      [makeRecord({ brewedAt: at(28, 9) })],
      byId,
      [],
      now,
      16
    )
    assert.equal(weeks.length, 16)
    assert.ok(weeks.every((w) => w.length === 7 && w[0].date.getDay() === 1))
    const lastWeek = weeks.at(-1)!
    assert.equal(lastWeek[0].key, '2026-12-28')
    assert.equal(lastWeek[0].cups, 1)
    assert.deepEqual(lastWeek.map((d) => d.isFuture), [false, false, true, true, true, true, true])
  })
})

describe('Local dates', () => {
  it('round-trips keys, rejects impossible dates and counts calendar days', () => {
    assert.equal(toDateKey(parseDateKey('2026-01-09')!), '2026-01-09')
    assert.equal(parseDateKey('2026-02-30'), null)
    assert.equal(parseDateKey('2026-1-9'), null)
    assert.equal(daysBetween(new Date(2026, 1, 28, 23), new Date(2026, 2, 1, 1)), 1)
    // Spans DST changes in both hemispheres when run under such a TZ
    assert.equal(daysBetween(new Date(2026, 0, 1), new Date(2027, 0, 1)), 365)
  })
})

describe('Backup & archive numbering', () => {
  it('round-trips the full v2 backup', () => {
    const data = {
      records: [makeRecord({ beanId: 'bean-1', beanName: '耶加雪菲 水洗' })],
      beans: [makeBean()],
      wishlist: ['yirgacheffe-v60'],
      tunings: {
        'yirgacheffe-v60': { doseDelta: 0.5, waterDelta: 0, tempDelta: -1, grindDelta: 1 },
      },
      gear: { owned: ['pourover' as const], only: true },
      bestQuizScore: 4,
      bestBlindStreak: 7,
    }
    assert.deepEqual(parseBackup(serializeBackup(data), COFFEE_EXHIBITS), data)
  })

  it('still imports legacy arrays and refuses unrelated JSON', () => {
    const legacy = parseBackup(
      JSON.stringify([
        { recordId: 'a', coffeeId: 'yirgacheffe-v60' },
        { recordId: 'a', coffeeId: 'yirgacheffe-v60' },
        { nope: 1 },
      ]),
      COFFEE_EXHIBITS
    )
    assert.equal(legacy?.records.length, 1)
    assert.deepEqual(legacy?.beans, [])
    assert.equal(parseBackup('{"records":[]}', COFFEE_EXHIBITS), null)
    assert.equal(parseBackup('null', COFFEE_EXHIBITS), null)
    assert.throws(() => parseBackup('{oops', COFFEE_EXHIBITS))
  })

  it('never reissues a catalog number that is still in use', () => {
    const records = ['#2026-003', '#2026-001', '#2026-IMP'].map((catalogNumber, i) =>
      makeRecord({ recordId: `n${i}`, catalogNumber })
    )
    assert.equal(getNextCatalogSeq(records), 4)
    assert.equal(getNextCatalogSeq([]), 1)
  })

  it('appends the bean column to CSV', () => {
    const [header, row] = formatArchiveCsv([
      makeRecord({ beanId: 'b', beanName: '耶加雪菲' }),
    ]).split('\r\n')
    assert.ok(header.endsWith(',使用豆子'))
    assert.ok(row.endsWith(',耶加雪菲'))
  })
})

describe('Release metadata', () => {
  it('keeps package, lockfile and in-app versions aligned', () => {
    const read = (file: string) =>
      JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'))
    assert.equal(read('package.json').version, APP_SEMVER)
    assert.equal(read('package-lock.json').version, APP_SEMVER)
    assert.ok(APP_SEMVER.startsWith(APP_VERSION.slice(1)))
  })
})
