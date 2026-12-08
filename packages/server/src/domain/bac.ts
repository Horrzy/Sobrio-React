// Autor: Tým / Společné
// BAC engine — Widmarkův vzorec s lineární absorpcí a eliminací.
// Čisté funkce bez I/O; stejný engine používá reálný odhad i simulátor.

import { MAX_CURVE_POINTS, WIDMARK_R, type Sex } from '@sobrio/shared'

export const MINUTE_MS = 60_000

export type Dose = { at: number; grams: number }

export type Metabolism = {
  weightKg: number
  sex: Sex
  eliminationRatePerHour: number
  absorptionMinutes: number
}

export type CurveSample = { at: number; promile: number }

export type BacCurve = {
  /** Počátek dopočítané řady (první uvažovaná dávka nebo `from`). */
  start: number
  to: number
  /** Konec interně dopočítané řady — sem sahá hledání střízlivosti. */
  computedTo: number
  points: CurveSample[]
  /** Maximum ve viditelném okně `from`–`to`. */
  peak: CurveSample
  promileAt: (ms: number) => number
}

export type BuildCurveInput = {
  doses: readonly Dose[]
  metabolism: Metabolism
  from: number
  to: number
  /** Jak daleko za `to` dopočítat kvůli hledání střízlivosti. */
  searchUntil: number
}

/** Absorpce je lineární: jaký podíl dávky je v čase `elapsedMs` už v krvi. */
function absorbedShare(elapsedMs: number, absorptionMs: number): number {
  if (absorptionMs <= 0 || elapsedMs >= absorptionMs) return 1
  return elapsedMs <= 0 ? 0 : elapsedMs / absorptionMs
}

export function buildBacCurve(input: BuildCurveInput): BacCurve {
  const { metabolism, from, to } = input
  const r = WIDMARK_R[metabolism.sex]
  const absorptionMs = metabolism.absorptionMinutes * MINUTE_MS
  const eliminationPerMinute = metabolism.eliminationRatePerHour / 60
  const divisor = metabolism.weightKg * r

  // Dávka odbouraná ještě před `from` nemůže ovlivnit stav od `from` dál.
  const doses = input.doses
    .filter((dose) => dose.grams > 0)
    .filter((dose) => {
      const peakPromile = dose.grams / divisor
      const clearedAt = dose.at + absorptionMs + (peakPromile / metabolism.eliminationRatePerHour) * 3_600_000
      return clearedAt > from
    })
    .sort((left, right) => left.at - right.at)

  const absorbedAt = doses.reduce((latest, dose) => Math.max(latest, dose.at + absorptionMs), from)
  const start = Math.min(from, doses[0]?.at ?? from)
  const computedTo = Math.max(to, input.searchUntil, absorbedAt)
  const minutes = Math.max(0, Math.round((computedTo - start) / MINUTE_MS))

  const absorbedPromileAt = (at: number): number => {
    let grams = 0
    for (const dose of doses) {
      if (dose.at > at) break
      grams += dose.grams * absorbedShare(at - dose.at, absorptionMs)
    }
    return grams / divisor
  }

  // Křivka po minutách: absorpce přidává, eliminace ubírá, pod nulí se alkohol nezastaví.
  const values = new Float64Array(minutes + 1)
  let absorbedPrev = absorbedPromileAt(start)
  let current = absorbedPrev
  for (let minute = 1; minute <= minutes; minute += 1) {
    const at = start + minute * MINUTE_MS
    // Po dokončené absorpci a vynulování už křivka zůstane nulová — zbytek řady přeskočíme.
    if (current === 0 && at > absorbedAt) break
    const absorbedNow = absorbedPromileAt(at)
    current = Math.max(0, current + (absorbedNow - absorbedPrev) - eliminationPerMinute)
    absorbedPrev = absorbedNow
    values[minute] = current
  }

  const promileAt = (ms: number): number => {
    const offset = (ms - start) / MINUTE_MS
    if (offset <= 0) return values[0] ?? 0
    if (offset >= minutes) return values[minutes] ?? 0
    const lower = Math.floor(offset)
    const left = values[lower] ?? 0
    const right = values[lower + 1] ?? left
    return left + (right - left) * (offset - lower)
  }

  const windowStart = Math.min(minutes, Math.max(0, Math.ceil((from - start) / MINUTE_MS)))
  const windowEnd = Math.min(minutes, Math.max(windowStart, Math.floor((to - start) / MINUTE_MS)))

  let peakMinute = windowStart
  for (let minute = windowStart; minute <= windowEnd; minute += 1) {
    if ((values[minute] ?? 0) > (values[peakMinute] ?? 0)) peakMinute = minute
  }

  const points: CurveSample[] = []
  const stride = Math.max(1, Math.ceil((windowEnd - windowStart) / MAX_CURVE_POINTS))
  for (let minute = windowStart; minute <= windowEnd; minute += stride) {
    points.push({ at: start + minute * MINUTE_MS, promile: values[minute] ?? 0 })
  }
  if (points[points.length - 1]?.at !== to) {
    points.push({ at: to, promile: promileAt(to) })
  }

  return {
    start,
    to,
    computedTo,
    points,
    peak: { at: start + peakMinute * MINUTE_MS, promile: values[peakMinute] ?? 0 },
    promileAt,
  }
}

/**
 * Celé minuty od `now` do chvíle, kdy odhad klesne na `targetPromile`.
 * Rozhoduje poslední minuta nad cílem — čerstvá dávka teprve stoupá, takže
 * „teď pod cílem“ ještě neznamená střízlivost. `0` = pod cílem a zůstane,
 * `null` = v limitu `limitHours` klesnout nestihne.
 */
export function minutesUntilAtMost(
  curve: BacCurve,
  now: number,
  targetPromile: number,
  limitHours: number,
): number | null {
  const scanUntil = Math.min(now + limitHours * 3_600_000, curve.computedTo)
  if (curve.promileAt(scanUntil) > targetPromile) return null

  let lastMinuteOver = -1
  for (let at = now; at <= scanUntil; at += MINUTE_MS) {
    if (curve.promileAt(at) > targetPromile) lastMinuteOver = at
  }
  if (lastMinuteOver === -1) return 0
  return Math.round((lastMinuteOver + MINUTE_MS - now) / MINUTE_MS)
}
