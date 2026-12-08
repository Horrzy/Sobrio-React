// Autor: Tým / Společné
// Hranice dnů a týdnů v místním pásmu — včetně přechodů letního a zimního času.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addZonedDays,
  civilDateKey,
  civilDateTimeAt,
  isoWeekOf,
  resolveTimeZone,
  startOfZonedDay,
  startOfZonedWeek,
  zonedTimeToUtc,
} from './time'

const PRAGUE = 'Europe/Prague'

test('místní půlnoc v zimním čase je 23:00 UTC předchozího dne', () => {
  const day = startOfZonedDay(Date.UTC(2026, 0, 15, 12, 0, 0), PRAGUE)
  assert.equal(new Date(day).toISOString(), '2026-01-14T23:00:00.000Z')
  assert.equal(civilDateKey(day, PRAGUE), '2026-01-15')
})

test('místní půlnoc v letním čase je 22:00 UTC předchozího dne', () => {
  const day = startOfZonedDay(Date.UTC(2026, 6, 15, 12, 0, 0), PRAGUE)
  assert.equal(new Date(day).toISOString(), '2026-07-14T22:00:00.000Z')
})

test('přechod na letní čas zkrátí den na 23 hodin', () => {
  // 29. 3. 2026 — v ČR se posouvá čas z 02:00 na 03:00.
  const start = startOfZonedDay(Date.UTC(2026, 2, 29, 12, 0, 0), PRAGUE)
  const next = startOfZonedDay(Date.UTC(2026, 2, 30, 12, 0, 0), PRAGUE)
  assert.equal(civilDateKey(start, PRAGUE), '2026-03-29')
  assert.equal(next - start, 23 * 3_600_000)
})

test('přechod na zimní čas prodlouží den na 25 hodin', () => {
  const start = startOfZonedDay(Date.UTC(2026, 9, 25, 12, 0, 0), PRAGUE)
  const next = startOfZonedDay(Date.UTC(2026, 9, 26, 12, 0, 0), PRAGUE)
  assert.equal(civilDateKey(start, PRAGUE), '2026-10-25')
  assert.equal(next - start, 25 * 3_600_000)
})

test('posun o dny zachová místní hodinu, ne UTC', () => {
  const start = zonedTimeToUtc(2026, 3, 28, 12, 0, PRAGUE)
  const next = addZonedDays(start, 1, PRAGUE)
  assert.equal(civilDateKey(next, PRAGUE), '2026-03-29')
  assert.equal(civilDateTimeAt(next, PRAGUE).hour, 0)
})

test('týden začíná pondělím místního času', () => {
  // Středa 15. 7. 2026 → pondělí 13. 7. 2026.
  const monday = startOfZonedWeek(Date.UTC(2026, 6, 15, 12, 0, 0), PRAGUE)
  assert.equal(civilDateKey(monday, PRAGUE), '2026-07-13')
  // Neděle 19. 7. 2026 v poledne místního času patří do stejného týdne.
  const sunday = startOfZonedWeek(Date.UTC(2026, 6, 19, 12, 0, 0), PRAGUE)
  assert.equal(civilDateKey(sunday, PRAGUE), '2026-07-13')
})

test('pondělí je samo svým začátkem týdne', () => {
  const monday = zonedTimeToUtc(2026, 7, 13, 0, 0, PRAGUE)
  assert.equal(startOfZonedWeek(monday, PRAGUE), monday)
})

test('ISO týden a rok odpovídají kalendáři', () => {
  // 1. 1. 2027 je pátek → patří do 53. týdne roku 2026.
  assert.deepEqual(isoWeekOf(zonedTimeToUtc(2027, 1, 1, 12, 0, PRAGUE), PRAGUE), {
    isoYear: 2026,
    isoWeek: 53,
  })
  // 4. 1. 2027 je pondělí → první týden roku 2027.
  assert.deepEqual(isoWeekOf(zonedTimeToUtc(2027, 1, 4, 12, 0, PRAGUE), PRAGUE), {
    isoYear: 2027,
    isoWeek: 1,
  })
})

test('posun přes Silvestra změní rok data', () => {
  const silvester = zonedTimeToUtc(2026, 12, 31, 0, 0, PRAGUE)
  assert.equal(civilDateKey(addZonedDays(silvester, 1, PRAGUE), PRAGUE), '2027-01-01')
})

test('pásmo jde vynutit proměnnou SOBRIO_TZ', () => {
  const original = process.env.SOBRIO_TZ
  process.env.SOBRIO_TZ = 'America/New_York'
  try {
    assert.equal(resolveTimeZone(), 'America/New_York')
  } finally {
    if (original === undefined) delete process.env.SOBRIO_TZ
    else process.env.SOBRIO_TZ = original
  }
})

test('UTC pásmo má půlnoc na půlnoci UTC', () => {
  const day = startOfZonedDay(Date.UTC(2026, 4, 1, 18, 0, 0), 'UTC')
  assert.equal(new Date(day).toISOString(), '2026-05-01T00:00:00.000Z')
})
