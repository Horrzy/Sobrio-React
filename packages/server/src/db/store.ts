// Autor: Tým / Společné
// Perzistence nad SQLite: mapování řádků na entity a všechny dotazy na jednom místě.
// Doménové jádro o této vrstvě neví, aplikační moduly ji dostávají jako závislost.

import { randomUUID } from 'node:crypto'
import type { Database as SqliteDatabase } from 'better-sqlite3'
import type {
  ConsumptionEntry,
  CreateCatalogItemRequest,
  DrinkCatalogItem,
  DrinkingSession,
  Scenario,
  ScenarioItem,
  Sex,
  UpdateProfileRequest,
  UserProfile,
} from '@sobrio/shared'
import { DEFAULT_ABSORPTION_MINUTES, DEFAULT_ELIMINATION_RATE_PER_HOUR } from '@sobrio/shared'

export const PROFILE_ID = 'default'

type ProfileRow = {
  id: string
  weight_kg: number
  sex: Sex
  age: number
  elimination_rate_per_hour: number
  absorption_minutes: number
  target_promile: number
  weekly_alcohol_limit_grams: number | null
  sober_days_target_per_week: number | null
}

type CatalogRow = {
  id: string
  name: string
  volume_ml: number
  abv_percent: number
  icon_key: string
  is_favorite: number
  is_custom: number
  created_at: string
}

type EntryRow = {
  id: string
  catalog_item_id: string | null
  label: string
  volume_ml: number
  abv_percent: number
  consumed_at: string
  session_id: string
  note: string | null
}

type SessionRow = {
  id: string
  started_at: string
  ended_at: string | null
  name: string | null
}

type ScenarioRow = {
  id: string
  name: string
  assumed_weight_kg: number | null
  assumed_elimination_rate: number | null
  items_json: string
  created_at: string
}

const toProfile = (row: ProfileRow): UserProfile => ({
  id: row.id,
  weightKg: row.weight_kg,
  sex: row.sex,
  age: row.age,
  eliminationRatePerHour: row.elimination_rate_per_hour,
  absorptionMinutes: row.absorption_minutes,
  targetPromile: row.target_promile,
  weeklyAlcoholLimitGrams: row.weekly_alcohol_limit_grams,
  soberDaysTargetPerWeek: row.sober_days_target_per_week,
})

const toCatalogItem = (row: CatalogRow): DrinkCatalogItem => ({
  id: row.id,
  name: row.name,
  volumeMl: row.volume_ml,
  abvPercent: row.abv_percent,
  iconKey: row.icon_key,
  isFavorite: row.is_favorite === 1,
  isCustom: row.is_custom === 1,
  createdAt: row.created_at,
})

const toEntry = (row: EntryRow): ConsumptionEntry => ({
  id: row.id,
  catalogItemId: row.catalog_item_id,
  label: row.label,
  volumeMl: row.volume_ml,
  abvPercent: row.abv_percent,
  consumedAt: row.consumed_at,
  sessionId: row.session_id,
  note: row.note,
})

const toSession = (row: SessionRow): DrinkingSession => ({
  id: row.id,
  startedAt: row.started_at,
  endedAt: row.ended_at,
  name: row.name,
})

const toScenario = (row: ScenarioRow): Scenario => ({
  id: row.id,
  name: row.name,
  assumedWeightKg: row.assumed_weight_kg,
  assumedEliminationRate: row.assumed_elimination_rate,
  items: JSON.parse(row.items_json) as ScenarioItem[],
  createdAt: row.created_at,
})

export function getProfile(db: SqliteDatabase): UserProfile {
  const row = db.prepare('SELECT * FROM profile WHERE id = ?').get(PROFILE_ID) as
    | ProfileRow
    | undefined
  if (row) return toProfile(row)

  // Pojistka pro DB bez seedu (např. testovací in-memory bez `seed`).
  db.prepare(
    `INSERT INTO profile (id, weight_kg, sex, age, elimination_rate_per_hour, absorption_minutes, target_promile, weekly_alcohol_limit_grams, sober_days_target_per_week)
     VALUES (?, 80, 'x', 25, ?, ?, 0, NULL, NULL)`,
  ).run(PROFILE_ID, DEFAULT_ELIMINATION_RATE_PER_HOUR, DEFAULT_ABSORPTION_MINUTES)
  return getProfile(db)
}

export function updateProfile(db: SqliteDatabase, patch: UpdateProfileRequest): UserProfile {
  const current = getProfile(db)
  const merged = { ...current, ...patch }
  db.prepare(
    `UPDATE profile
     SET weight_kg = ?, sex = ?, age = ?, elimination_rate_per_hour = ?, absorption_minutes = ?,
         target_promile = ?, weekly_alcohol_limit_grams = ?, sober_days_target_per_week = ?
     WHERE id = ?`,
  ).run(
    merged.weightKg,
    merged.sex,
    merged.age,
    merged.eliminationRatePerHour,
    merged.absorptionMinutes,
    merged.targetPromile,
    merged.weeklyAlcoholLimitGrams,
    merged.soberDaysTargetPerWeek,
    PROFILE_ID,
  )
  return getProfile(db)
}

export function listCatalog(db: SqliteDatabase): DrinkCatalogItem[] {
  const rows = db
    .prepare('SELECT * FROM catalog_items ORDER BY is_favorite DESC, name COLLATE NOCASE ASC')
    .all() as CatalogRow[]
  return rows.map(toCatalogItem)
}

export function getCatalogItem(db: SqliteDatabase, id: string): DrinkCatalogItem | null {
  const row = db.prepare('SELECT * FROM catalog_items WHERE id = ?').get(id) as CatalogRow | undefined
  return row ? toCatalogItem(row) : null
}

export function insertCatalogItem(
  db: SqliteDatabase,
  input: CreateCatalogItemRequest,
): DrinkCatalogItem {
  const id = randomUUID()
  db.prepare(
    `INSERT INTO catalog_items (id, name, volume_ml, abv_percent, icon_key, is_favorite, is_custom, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
  ).run(
    id,
    input.name,
    input.volumeMl,
    input.abvPercent,
    input.iconKey,
    input.isFavorite ? 1 : 0,
    new Date().toISOString(),
  )
  return getCatalogItem(db, id)!
}

export function updateCatalogItem(
  db: SqliteDatabase,
  id: string,
  patch: Partial<CreateCatalogItemRequest>,
): DrinkCatalogItem | null {
  const current = getCatalogItem(db, id)
  if (!current) return null
  const merged = { ...current, ...patch }
  db.prepare(
    `UPDATE catalog_items SET name = ?, volume_ml = ?, abv_percent = ?, icon_key = ?, is_favorite = ? WHERE id = ?`,
  ).run(
    merged.name,
    merged.volumeMl,
    merged.abvPercent,
    merged.iconKey,
    merged.isFavorite ? 1 : 0,
    id,
  )
  return getCatalogItem(db, id)
}

/** Smazání je trvalé; historie zůstává, protože záznamy drží vlastní snapshot objemu a ABV. */
export function deleteCatalogItem(db: SqliteDatabase, id: string): boolean {
  return db.prepare('DELETE FROM catalog_items WHERE id = ?').run(id).changes > 0
}

export function listEntries(db: SqliteDatabase): ConsumptionEntry[] {
  const rows = db
    .prepare('SELECT * FROM entries ORDER BY consumed_at ASC, rowid ASC')
    .all() as EntryRow[]
  return rows.map(toEntry)
}

export function listSessionEntries(db: SqliteDatabase, sessionId: string): ConsumptionEntry[] {
  const rows = db
    .prepare('SELECT * FROM entries WHERE session_id = ? ORDER BY consumed_at ASC, rowid ASC')
    .all(sessionId) as EntryRow[]
  return rows.map(toEntry)
}

export function getEntry(db: SqliteDatabase, id: string): ConsumptionEntry | null {
  const row = db.prepare('SELECT * FROM entries WHERE id = ?').get(id) as EntryRow | undefined
  return row ? toEntry(row) : null
}

export type NewEntry = Omit<ConsumptionEntry, 'id'>

export function insertEntry(db: SqliteDatabase, entry: NewEntry): ConsumptionEntry {
  const id = randomUUID()
  db.prepare(
    `INSERT INTO entries (id, catalog_item_id, label, volume_ml, abv_percent, consumed_at, session_id, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    entry.catalogItemId,
    entry.label,
    entry.volumeMl,
    entry.abvPercent,
    entry.consumedAt,
    entry.sessionId,
    entry.note,
  )
  return getEntry(db, id)!
}

export function updateEntry(
  db: SqliteDatabase,
  id: string,
  patch: Partial<Omit<ConsumptionEntry, 'id' | 'sessionId' | 'catalogItemId'>>,
): ConsumptionEntry | null {
  const current = getEntry(db, id)
  if (!current) return null
  const merged = { ...current, ...patch }
  db.prepare(
    'UPDATE entries SET label = ?, volume_ml = ?, abv_percent = ?, consumed_at = ?, note = ? WHERE id = ?',
  ).run(merged.label, merged.volumeMl, merged.abvPercent, merged.consumedAt, merged.note, id)
  return getEntry(db, id)
}

export function deleteEntry(db: SqliteDatabase, id: string): boolean {
  return db.prepare('DELETE FROM entries WHERE id = ?').run(id).changes > 0
}

export function getSession(db: SqliteDatabase, id: string): DrinkingSession | null {
  const row = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as SessionRow | undefined
  return row ? toSession(row) : null
}

/** Aktivní seance je odvozená z `ended_at IS NULL`; jedinečnost hlídá částečný index v migraci 2. */
export function getActiveSession(db: SqliteDatabase): DrinkingSession | null {
  const row = db
    .prepare('SELECT * FROM sessions WHERE ended_at IS NULL ORDER BY started_at DESC LIMIT 1')
    .get() as SessionRow | undefined
  return row ? toSession(row) : null
}

export function listSessions(db: SqliteDatabase): DrinkingSession[] {
  const rows = db
    .prepare('SELECT * FROM sessions ORDER BY started_at DESC, rowid DESC')
    .all() as SessionRow[]
  return rows.map(toSession)
}

export function countSessions(db: SqliteDatabase): number {
  return (db.prepare('SELECT COUNT(*) AS count FROM sessions').get() as { count: number }).count
}

export function insertSession(db: SqliteDatabase, startedAt: string): DrinkingSession {
  const id = randomUUID()
  db.prepare('INSERT INTO sessions (id, started_at, ended_at, name) VALUES (?, ?, NULL, NULL)').run(
    id,
    startedAt,
  )
  return getSession(db, id)!
}

export function updateSession(
  db: SqliteDatabase,
  id: string,
  patch: { name?: string | null; startedAt?: string },
): DrinkingSession | null {
  const current = getSession(db, id)
  if (!current) return null
  // `undefined` znamená „neměnit“ — `started_at` je NOT NULL, nesmí se přepsat na undefined.
  const merged = {
    startedAt: patch.startedAt ?? current.startedAt,
    name: patch.name === undefined ? current.name : patch.name,
  }
  db.prepare('UPDATE sessions SET started_at = ?, name = ? WHERE id = ?').run(
    merged.startedAt,
    merged.name,
    id,
  )
  return getSession(db, id)
}

export function closeSession(
  db: SqliteDatabase,
  id: string,
  endedAt: string,
  name?: string | null,
): DrinkingSession | null {
  const current = getSession(db, id)
  if (!current) return null
  db.prepare('UPDATE sessions SET ended_at = ?, name = ? WHERE id = ?').run(
    endedAt,
    name === undefined ? current.name : name,
    id,
  )
  return getSession(db, id)
}

export function deleteSession(db: SqliteDatabase, id: string): boolean {
  return db.prepare('DELETE FROM sessions WHERE id = ?').run(id).changes > 0
}

export function listScenarios(db: SqliteDatabase): Scenario[] {
  const rows = db
    .prepare('SELECT * FROM scenarios ORDER BY created_at DESC, rowid DESC')
    .all() as ScenarioRow[]
  return rows.map(toScenario)
}

export function getScenario(db: SqliteDatabase, id: string): Scenario | null {
  const row = db.prepare('SELECT * FROM scenarios WHERE id = ?').get(id) as ScenarioRow | undefined
  return row ? toScenario(row) : null
}

export type NewScenario = Omit<Scenario, 'id' | 'createdAt'>

export function insertScenario(db: SqliteDatabase, scenario: NewScenario): Scenario {
  const id = randomUUID()
  db.prepare(
    `INSERT INTO scenarios (id, name, assumed_weight_kg, assumed_elimination_rate, items_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    scenario.name,
    scenario.assumedWeightKg,
    scenario.assumedEliminationRate,
    JSON.stringify(scenario.items),
    new Date().toISOString(),
  )
  return getScenario(db, id)!
}

export function updateScenario(
  db: SqliteDatabase,
  id: string,
  patch: Partial<NewScenario>,
): Scenario | null {
  const current = getScenario(db, id)
  if (!current) return null
  const merged = { ...current, ...patch }
  db.prepare(
    `UPDATE scenarios SET name = ?, assumed_weight_kg = ?, assumed_elimination_rate = ?, items_json = ? WHERE id = ?`,
  ).run(
    merged.name,
    merged.assumedWeightKg,
    merged.assumedEliminationRate,
    JSON.stringify(merged.items),
    id,
  )
  return getScenario(db, id)
}

export function deleteScenario(db: SqliteDatabase, id: string): boolean {
  return db.prepare('DELETE FROM scenarios WHERE id = ?').run(id).changes > 0
}
