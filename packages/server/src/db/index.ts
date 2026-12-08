// Autor: Tým / Společné
// Otevření databáze, migrace a seed výchozích dat.

import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  DEFAULT_ABSORPTION_MINUTES,
  DEFAULT_ELIMINATION_RATE_PER_HOUR,
} from '@sobrio/shared'
import { migrations } from './schema'

/** Výchozí umístění souboru DB: `packages/server/data/sobrio.sqlite`. */
export const defaultDatabasePath = fileURLToPath(
  new URL('../../data/sobrio.sqlite', import.meta.url),
)

export const databasePath = (): string => process.env.SOBRIO_DB ?? defaultDatabasePath

export function openDatabase(path = databasePath()): Database.Database {
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true })
  }
  const db = new Database(path)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  migrate(db)
  seed(db)
  return db
}

/** Aplikuje migrace, které v DB ještě nejsou (řízeno PRAGMA user_version). */
export function migrate(db: Database.Database): void {
  const current = db.pragma('user_version', { simple: true }) as number
  for (let version = current; version < migrations.length; version += 1) {
    db.exec(migrations[version]!)
    db.pragma(`user_version = ${version + 1}`)
  }
}

/** Doplní profil a katalog, jen když je DB prázdná — seed nikdy nepřepisuje uživatelská data. */
export function seed(db: Database.Database): void {
  const profileCount = db.prepare('SELECT COUNT(*) AS count FROM profile').get() as {
    count: number
  }
  if (profileCount.count === 0) {
    db.prepare(
      `INSERT INTO profile (id, weight_kg, sex, age, elimination_rate_per_hour, absorption_minutes, target_promile, weekly_alcohol_limit_grams, sober_days_target_per_week)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run('default', 80, 'x', 25, DEFAULT_ELIMINATION_RATE_PER_HOUR, DEFAULT_ABSORPTION_MINUTES, 0, null, null)
  }

  const catalogCount = db.prepare('SELECT COUNT(*) AS count FROM catalog_items').get() as {
    count: number
  }
  if (catalogCount.count === 0) {
    const insert = db.prepare(
      `INSERT INTO catalog_items (id, name, volume_ml, abv_percent, icon_key, is_favorite, is_custom, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    )
    const createdAt = new Date().toISOString()
    // UUID, protože kontrakt v `@sobrio/shared` vyžaduje UUID i pro seed položky.
    const items: Array<[string, string, number, number, string, number]> = [
      ['0f8fad5b-d9cb-469f-a165-70867728950e', 'Pivo', 500, 5, 'beer', 1],
      ['7c9e6679-7425-40de-944b-e07fc1f90ae7', 'Víno', 200, 12, 'wine', 1],
      ['3f2504e0-4f89-41d3-9a0c-0305e82c3301', 'Panák', 40, 40, 'shot', 0],
      ['16fd2706-8baf-433b-82eb-8c7fada847da', 'Míchaný drink', 250, 10, 'cocktail', 0],
    ]
    const insertAll = db.transaction(() => {
      for (const [id, name, volumeMl, abvPercent, iconKey, isFavorite] of items) {
        insert.run(id, name, volumeMl, abvPercent, iconKey, isFavorite, createdAt)
      }
    })
    insertAll()
  }
}
