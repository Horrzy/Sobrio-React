// Autor: Tým / Společné
// Odhad jako celek: okna, pásma, střízlivost a chování při prázdné evidenci.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeEstimation, type EstimationInput } from './estimation'

const T0 = Date.UTC(2026, 4, 1, 18, 0, 0)

const input = (overrides: Partial<EstimationInput> = {}): EstimationInput => ({
  doses: [{ at: T0 - 60 * 60_000, grams: 19.725 }],
  metabolism: {
    weightKg: 80,
    sex: 'x',
    eliminationRatePerHour: 0.15,
    absorptionMinutes: 30,
  },
  targetPromile: 0,
  at: T0,
  ...overrides,
})

test('prázdná evidence znamená nulu a nulovou křivku', () => {
  const estimation = computeEstimation(input({ doses: [] }))
  assert.equal(estimation.promile, 0)
  assert.equal(estimation.peakPromile, 0)
  assert.equal(estimation.minutesUntilSober, 0)
  assert.equal(estimation.soberAt, new Date(T0).toISOString())
  assert.equal(estimation.band, 'below-limit')
})

test('odhad vrací časy jako ISO stringy a okna podle vstupu', () => {
  const estimation = computeEstimation(input({ historyHours: 2, horizonHours: 3 }))
  assert.equal(estimation.at, new Date(T0).toISOString())
  assert.equal(estimation.from, new Date(T0 - 2 * 3_600_000).toISOString())
  assert.equal(estimation.to, new Date(T0 + 3 * 3_600_000).toISOString())
  assert.equal(estimation.historyHours, 2)
  assert.equal(estimation.horizonHours, 3)
})

test('okna se ořezávají na povolené meze', () => {
  const estimation = computeEstimation(input({ historyHours: 500, horizonHours: 500 }))
  assert.equal(estimation.historyHours, 24)
  assert.equal(estimation.horizonHours, 48)
})

test('křivka začíná na `from` a končí na `to`', () => {
  const estimation = computeEstimation(input({ historyHours: 1, horizonHours: 2 }))
  assert.equal(estimation.curve[0]?.at, estimation.from)
  assert.equal(estimation.curve[estimation.curve.length - 1]?.at, estimation.to)
})

test('pásma se mění s hladinou', () => {
  const heavy = computeEstimation(input({ doses: [{ at: T0 - 3 * 3_600_000, grams: 200 }] }))
  assert.ok(heavy.promile > 2)
  assert.equal(heavy.band, 'severe')
})

test('jedno pivo po hodině je podlimitní', () => {
  const estimation = computeEstimation(input())
  assert.ok(estimation.promile > 0 && estimation.promile < 0.5)
  assert.equal(estimation.band, 'below-limit')
})

test('cíl posune čas střízlivosti dřív', () => {
  const toZero = computeEstimation(input({ targetPromile: 0 }))
  const toHalf = computeEstimation(input({ targetPromile: 0.2 }))
  assert.ok(toZero.minutesUntilSober !== null && toHalf.minutesUntilSober !== null)
  assert.ok(toHalf.minutesUntilSober < toZero.minutesUntilSober)
  assert.equal(toHalf.targetPromile, 0.2)
})

test('aktivní seance se propisuje do odhadu', () => {
  const activeSession = {
    id: '5c1f0f4a-1111-4222-8333-944455556666',
    startedAt: new Date(T0 - 60 * 60_000).toISOString(),
    drinks: 1,
    grams: 19.725,
    calories: 138.075,
  }
  const estimation = computeEstimation(input({ activeSession }))
  assert.deepEqual(estimation.activeSession, activeSession)
  assert.equal(computeEstimation(input()).activeSession, null)
})

test('budoucí dávka ještě neovlivní aktuální promile', () => {
  const estimation = computeEstimation(
    input({ doses: [{ at: T0 + 2 * 3_600_000, grams: 40 }] }),
  )
  assert.equal(estimation.promile, 0)
  assert.ok(estimation.peakPromile > 0)
})
