// Autor: Tým / Společné
// BAC křivka: Widmark, lineární absorpce, lineární eliminace, ořez na nulu.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildBacCurve, minutesUntilAtMost, MINUTE_MS, type Metabolism } from './bac'

const T0 = Date.UTC(2026, 4, 1, 18, 0, 0)

/** 19,725 g = půllitr 5% piva; při 80 kg a r = 0,61 je to 0,4042 ‰. */
const BEER_GRAMS = 19.725

const metabolism = (overrides: Partial<Metabolism> = {}): Metabolism => ({
  weightKg: 80,
  sex: 'x',
  eliminationRatePerHour: 0.15,
  absorptionMinutes: 30,
  ...overrides,
})

const curveFor = (metabolismOverrides: Partial<Metabolism> = {}, doses = [{ at: T0, grams: BEER_GRAMS }]) =>
  buildBacCurve({
    doses,
    metabolism: metabolism(metabolismOverrides),
    from: T0,
    to: T0 + 6 * 3_600_000,
    searchUntil: T0 + 72 * 3_600_000,
  })

test('bez dávek je odhad nulový a střízlivost nastává hned', () => {
  const curve = curveFor({}, [])
  assert.equal(curve.promileAt(T0), 0)
  assert.equal(curve.peak.promile, 0)
  assert.equal(minutesUntilAtMost(curve, T0, 0, 72), 0)
})

test('po dokončené absorpci odpovídá promile Widmarkově rovnici', () => {
  const curve = curveFor({ eliminationRatePerHour: 0 })
  // 19,725 / (80 × 0,61) = 0,4042 ‰
  assert.ok(Math.abs(curve.promileAt(T0 + 30 * MINUTE_MS) - 0.4042) < 0.001)
  assert.ok(Math.abs(curve.peak.promile - 0.4042) < 0.001)
})

test('absorpce je lineární — v polovině se vstřebá polovina dávky', () => {
  const curve = curveFor({ eliminationRatePerHour: 0 })
  const half = curve.promileAt(T0 + 15 * MINUTE_MS)
  assert.ok(Math.abs(half - 0.4042 / 2) < 0.001)
  assert.ok(curve.promileAt(T0 + 5 * MINUTE_MS) < half)
})

test('eliminace ubírá 0,15 ‰ za hodinu', () => {
  const curve = curveFor()
  // Po 30 minutách absorpce je plný účinek 0,4042 ‰ a 30 minut eliminace = 0,075 ‰.
  assert.ok(Math.abs(curve.promileAt(T0 + 30 * MINUTE_MS) - (0.4042 - 0.075)) < 0.002)
  const hourLater = curve.promileAt(T0 + 90 * MINUTE_MS)
  assert.ok(Math.abs(curve.promileAt(T0 + 30 * MINUTE_MS) - hourLater - 0.15) < 0.01)
})

test('křivka nikdy neklesne pod nulu a zůstane na ní', () => {
  const curve = curveFor()
  assert.equal(curve.promileAt(T0 + 6 * 3_600_000), 0)
  assert.equal(curve.promileAt(T0 + 24 * 3_600_000), 0)
  for (const point of curve.points) assert.ok(point.promile >= 0)
})

test('dávky se sčítají superpozicí', () => {
  const single = curveFor({ eliminationRatePerHour: 0 }).peak.promile
  const double = curveFor({ eliminationRatePerHour: 0 }, [
    { at: T0, grams: BEER_GRAMS },
    { at: T0, grams: BEER_GRAMS },
  ])
  assert.ok(Math.abs(double.peak.promile - 2 * single) < 0.001)
})

test('vyšší hmotnost znamená nižší promile', () => {
  const light = curveFor({ eliminationRatePerHour: 0, weightKg: 60 }).peak.promile
  const heavy = curveFor({ eliminationRatePerHour: 0, weightKg: 100 }).peak.promile
  assert.ok(heavy < light)
  assert.ok(Math.abs(light / heavy - 100 / 60) < 0.001)
})

test('pohlaví mění Widmarkův koeficient', () => {
  const male = curveFor({ eliminationRatePerHour: 0, sex: 'm' }).peak.promile
  const female = curveFor({ eliminationRatePerHour: 0, sex: 'f' }).peak.promile
  assert.ok(female > male)
  assert.ok(Math.abs(male / female - 0.55 / 0.68) < 0.001)
})

test('křivka je vzorkovaná po minutách a končí v `to`', () => {
  const curve = curveFor()
  assert.equal(curve.points[0]?.at, T0)
  assert.equal(curve.points[curve.points.length - 1]?.at, T0 + 6 * 3_600_000)
  for (let index = 1; index < curve.points.length; index += 1) {
    assert.ok(curve.points[index]!.at > curve.points[index - 1]!.at)
  }
})

test('špička je maximum viditelného okna, ne celé dopočítané řady', () => {
  const later = T0 + 5 * 3_600_000
  const curve = buildBacCurve({
    doses: [{ at: later, grams: 40 }],
    metabolism: metabolism(),
    from: T0,
    to: T0 + 3_600_000,
    searchUntil: later + 72 * 3_600_000,
  })
  // Dávka leží až za oknem `from`–`to`, špička okna proto musí být nulová.
  assert.equal(curve.peak.promile, 0)
  assert.ok(curve.promileAt(later + 30 * MINUTE_MS) > 0.5)
})

test('minuty do střízlivosti vedou k první minutě pod cílem', () => {
  const curve = curveFor()
  const minutes = minutesUntilAtMost(curve, T0, 0, 72)
  assert.ok(minutes !== null && minutes > 0)
  assert.equal(curve.promileAt(T0 + minutes * MINUTE_MS), 0)
  assert.ok(curve.promileAt(T0 + (minutes - 1) * MINUTE_MS) > 0)
})

test('vyšší cíl zkracuje čekání, nulový cíl ho prodlužuje', () => {
  const curve = curveFor()
  const toZero = minutesUntilAtMost(curve, T0, 0, 72)
  const toHalf = minutesUntilAtMost(curve, T0, 0.2, 72)
  assert.ok(toZero !== null && toHalf !== null)
  assert.ok(toHalf < toZero)
})

test('když se do limitu křivka nesníží, vrací se null', () => {
  const curve = curveFor()
  assert.equal(minutesUntilAtMost(curve, T0, 0, 0.5), null)
})

test('čerstvá dávka se nehlásí jako hotová střízlivost', () => {
  const curve = curveFor()
  // Těsně po nalití je promile ještě nulové, ale křivka teprve stoupá.
  assert.equal(curve.promileAt(T0), 0)
  const minutes = minutesUntilAtMost(curve, T0, 0, 72)
  assert.ok(minutes !== null && minutes > 60)
})

test('budoucí dávka zůstává před svým časem neúčinná', () => {
  const future = T0 + 3_600_000
  const curve = buildBacCurve({
    doses: [{ at: future, grams: 40 }],
    metabolism: metabolism(),
    from: T0,
    to: T0 + 6 * 3_600_000,
    searchUntil: future + 72 * 3_600_000,
  })
  assert.equal(curve.promileAt(T0 + 30 * MINUTE_MS), 0)
  assert.ok(curve.promileAt(future + 60 * MINUTE_MS) > 0)
})

test('dávka odbouraná před oknem nemá na okno vliv', () => {
  const old = T0 - 48 * 3_600_000
  const curve = buildBacCurve({
    doses: [{ at: old, grams: BEER_GRAMS }],
    metabolism: metabolism(),
    from: T0,
    to: T0 + 3_600_000,
    searchUntil: T0 + 72 * 3_600_000,
  })
  assert.equal(curve.peak.promile, 0)
  assert.equal(curve.promileAt(T0), 0)
})
