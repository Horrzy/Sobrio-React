// Autor: Tým / Společné
// Agregace statistik: denní součty, ISO týdny, trendy a série dnů.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { KCAL_PER_GRAM_ETHANOL, type UserProfile } from '@sobrio/shared'
import {
  buildStatsIndex,
  dailyStats,
  dateTotals,
  MAX_STATS_DAYS,
  statsSummary,
  weeklyBuckets,
  weeklyStats,
  type StatsEntry,
} from './stats'
import { zonedTimeToUtc } from './time'

const TZ = 'Europe/Prague'

/** Místní čas v Praze → milisekundy. */
const at = (year: number, month: number, day: number, hour: number, minute = 0): number =>
  zonedTimeToUtc(year, month, day, hour, minute, TZ)

const limits = (overrides: Partial<UserProfile> = {}): Pick<
  UserProfile,
  'weeklyAlcoholLimitGrams' | 'soberDaysTargetPerWeek'
> => ({
  weeklyAlcoholLimitGrams: null,
  soberDaysTargetPerWeek: null,
  ...overrides,
})

const index = (...entries: StatsEntry[]) => buildStatsIndex(entries)

test('denní součty sčítají záznamy podle místního data', () => {
  const totals = dateTotals(
    index(
      { at: at(2026, 5, 1, 20), grams: 10 },
      { at: at(2026, 5, 1, 23, 59), grams: 5 },
      { at: at(2026, 5, 2, 0, 1), grams: 7 },
    ),
    TZ,
  )
  assert.deepEqual(totals.get('2026-05-01'), { grams: 15, drinks: 2 })
  assert.deepEqual(totals.get('2026-05-02'), { grams: 7, drinks: 1 })
})

test('záznam před půlnocí UTC patří do místního dne', () => {
  // 22:30 UTC 1. 5. je v Praze 2. 5. 00:30.
  const totals = dateTotals(index({ at: Date.UTC(2026, 4, 1, 22, 30), grams: 10 }), TZ)
  assert.deepEqual([...totals.keys()], ['2026-05-02'])
})

test('denní rozpad má jeden záznam na každý den okna', () => {
  const statsIndex = index({ at: at(2026, 5, 1, 20), grams: 10 })
  const days = dailyStats(
    statsIndex,
    dateTotals(statsIndex, TZ),
    at(2026, 5, 1, 0),
    at(2026, 5, 4, 0),
    TZ,
  )
  assert.deepEqual(
    days.map((day) => day.date),
    ['2026-05-01', '2026-05-02', '2026-05-03'],
  )
  assert.equal(days[0]?.grams, 10)
  assert.equal(days[0]?.calories, 10 * KCAL_PER_GRAM_ETHANOL)
  assert.equal(days[0]?.drinks, 1)
  assert.equal(days[0]?.sober, false)
  assert.equal(days[1]?.sober, true)
})

test('týdenní okna začínají pondělím a nesou ISO číslo', () => {
  const statsIndex = index(
    { at: at(2026, 5, 4, 20), grams: 10 },
    { at: at(2026, 5, 12, 20), grams: 20 },
  )
  const weeks = weeklyBuckets(
    statsIndex,
    dateTotals(statsIndex, TZ),
    at(2026, 5, 4, 0),
    at(2026, 5, 18, 0),
    limits(),
    TZ,
  )
  assert.deepEqual(
    weeks.map((week) => week.weekStart),
    ['2026-05-04', '2026-05-11'],
  )
  assert.equal(weeks[0]?.grams, 10)
  assert.equal(weeks[1]?.grams, 20)
  assert.equal(weeks[0]?.isoWeek, 19)
  assert.equal(weeks[1]?.isoWeek, 20)
})

test('trend porovnává s předchozím týdnem', () => {
  const statsIndex = index(
    { at: at(2026, 5, 4, 20), grams: 10 },
    { at: at(2026, 5, 11, 20), grams: 30 },
  )
  const weeks = weeklyBuckets(
    statsIndex,
    dateTotals(statsIndex, TZ),
    at(2026, 5, 4, 0),
    at(2026, 5, 18, 0),
    limits(),
    TZ,
  )
  assert.equal(weeks[0]?.trend.direction, 'up')
  assert.equal(weeks[0]?.trend.previousGrams, 0)
  assert.equal(weeks[1]?.trend.direction, 'up')
  assert.equal(weeks[1]?.trend.gramsDelta, 20)
  assert.equal(weeks[1]?.trend.previousGrams, 10)
})

test('limit a cíl střízlivých dnů se vyhodnocují proti profilu', () => {
  const statsIndex = index(
    { at: at(2026, 5, 4, 20), grams: 60 },
    { at: at(2026, 5, 5, 20), grams: 60 },
  )
  const totals = dateTotals(statsIndex, TZ)
  const [week] = weeklyBuckets(
    statsIndex,
    totals,
    at(2026, 5, 4, 0),
    at(2026, 5, 11, 0),
    limits({ weeklyAlcoholLimitGrams: 100, soberDaysTargetPerWeek: 5 }),
    TZ,
  )
  assert.equal(week?.grams, 120)
  assert.equal(week?.weeklyLimitGrams, 100)
  assert.equal(week?.limitUsagePercent, 120)
  assert.equal(week?.limitExceeded, true)
  assert.equal(week?.drinkingDays, 2)
  assert.equal(week?.soberDays, 5)
  assert.equal(week?.soberDaysTargetMet, true)
})

test('bez limitu v profilu zůstávají limity prázdné', () => {
  const statsIndex = index({ at: at(2026, 5, 4, 20), grams: 60 })
  const [week] = weeklyBuckets(
    statsIndex,
    dateTotals(statsIndex, TZ),
    at(2026, 5, 4, 0),
    at(2026, 5, 11, 0),
    limits(),
    TZ,
  )
  assert.equal(week?.weeklyLimitGrams, null)
  assert.equal(week?.limitUsagePercent, null)
  assert.equal(week?.limitExceeded, null)
  assert.equal(week?.soberDaysTargetMet, null)
})

test('souhrn počítá součty, průměry a série dnů', () => {
  const statsIndex = index(
    { at: at(2026, 5, 1, 20), grams: 10 },
    { at: at(2026, 5, 2, 20), grams: 20 },
  )
  const summary = statsSummary(statsIndex, 2, limits(), at(2026, 5, 5, 12), TZ)
  assert.equal(summary.timeZone, TZ)
  assert.equal(summary.totals.grams, 30)
  assert.equal(summary.totals.drinks, 2)
  assert.equal(summary.totals.calories, 30 * KCAL_PER_GRAM_ETHANOL)
  assert.equal(summary.totals.sessions, 2)
  assert.equal(summary.totals.drinkingDays, 2)
  assert.equal(summary.averages.gramsPerDrinkingDay, 15)
  assert.equal(summary.streaks.soberDays, 3)
  assert.equal(summary.streaks.drinkingDays, 0)
})

test('série pije končí dneškem, ne posledním záznamem', () => {
  const statsIndex = index(
    { at: at(2026, 5, 1, 20), grams: 10 },
    { at: at(2026, 5, 4, 20), grams: 10 },
  )
  const summary = statsSummary(statsIndex, 0, limits(), at(2026, 5, 5, 12), TZ)
  // 5. 5. je střízlivý, 4. 5. ne → série střízlivých dnů je 1.
  assert.equal(summary.streaks.soberDays, 1)
  assert.equal(summary.currentWeek.weekStart, '2026-05-04')
})

test('prázdná evidence nedělí nulou', () => {
  const summary = statsSummary(index(), 0, limits(), at(2026, 5, 5, 12), TZ)
  assert.equal(summary.firstEntryAt, null)
  assert.equal(summary.totals.grams, 0)
  assert.equal(summary.averages.gramsPerWeek, 0)
  assert.equal(summary.averages.gramsPerDrinkingDay, 0)
  assert.equal(summary.streaks.soberDays, 0)
  assert.equal(summary.currentWeek.grams, 0)
})

test('týdenní přehled vrací dny i týdny a součty okna', () => {
  const statsIndex = index(
    { at: at(2026, 4, 27, 20), grams: 10 },
    { at: at(2026, 5, 8, 20), grams: 20 },
  )
  const stats = weeklyStats(
    statsIndex,
    at(2026, 5, 1, 0),
    at(2026, 5, 11, 0),
    limits(),
    TZ,
  )
  assert.equal(stats.days.length, 10)
  assert.equal(stats.weeks.length, 2)
  // Záznam z 27. 4. leží před oknem `from` = 1. 5., do součtu nepatří.
  assert.equal(stats.totals.grams, 20)
  assert.equal(stats.totals.drinks, 1)
  assert.equal(stats.totals.drinkingDays, 1)
  assert.equal(stats.totals.soberDays, 9)
})

test('záznamy mimo okno se do statistik nedostanou', () => {
  const statsIndex = index(
    { at: at(2026, 4, 1, 20), grams: 50 },
    { at: at(2026, 5, 5, 20), grams: 10 },
  )
  const stats = weeklyStats(statsIndex, at(2026, 5, 1, 0), at(2026, 5, 11, 0), limits(), TZ)
  assert.equal(stats.totals.grams, 10)
})

test('nejdelší okno nezkracuje nejnovější dny ani týdny', () => {
  const to = at(2026, 5, 11, 0)
  const stats = weeklyStats(index(), to - MAX_STATS_DAYS * 86_400_000, to, limits(), TZ)
  // Poslední den i týden musí dosáhnout konce okna, jinak by graf tiše končil v minulosti.
  assert.equal(stats.days.at(-1)?.date, '2026-05-10')
  assert.equal(stats.weeks.at(-1)?.weekStart, '2026-05-04')
  assert.ok(stats.days.length >= MAX_STATS_DAYS)
})
