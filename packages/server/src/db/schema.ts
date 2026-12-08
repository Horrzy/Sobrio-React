// Autor: Tým / Společné
// Schéma SQLite a seed — jediné místo, kde se mění DDL.
//
// Odhady promile se neukládají: vždy se přepočítávají z evidence a profilu.

// Migrace se aplikují postupně podle PRAGMA user_version; index v poli = číslo verze.
export const migrations: readonly string[] = [
  `
  CREATE TABLE profile (
    id TEXT PRIMARY KEY,
    weight_kg REAL NOT NULL,
    sex TEXT NOT NULL CHECK (sex IN ('m', 'f', 'x')),
    age INTEGER NOT NULL CHECK (age BETWEEN 18 AND 120),
    elimination_rate_per_hour REAL NOT NULL,
    absorption_minutes INTEGER NOT NULL,
    target_promile REAL NOT NULL,
    weekly_alcohol_limit_grams REAL,
    sober_days_target_per_week INTEGER
  );

  CREATE TABLE catalog_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    volume_ml INTEGER NOT NULL CHECK (volume_ml > 0),
    abv_percent REAL NOT NULL CHECK (abv_percent BETWEEN 0 AND 100),
    icon_key TEXT NOT NULL,
    is_favorite INTEGER NOT NULL DEFAULT 0,
    is_custom INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE sessions (
    id TEXT PRIMARY KEY,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    name TEXT
  );

  CREATE TABLE entries (
    id TEXT PRIMARY KEY,
    catalog_item_id TEXT REFERENCES catalog_items (id) ON DELETE SET NULL,
    label TEXT NOT NULL,
    volume_ml INTEGER NOT NULL CHECK (volume_ml > 0),
    abv_percent REAL NOT NULL CHECK (abv_percent BETWEEN 0 AND 100),
    consumed_at TEXT NOT NULL,
    session_id TEXT NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
    note TEXT
  );

  CREATE INDEX entries_session_id ON entries (session_id);
  CREATE INDEX entries_consumed_at ON entries (consumed_at);

  CREATE TABLE scenarios (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    assumed_weight_kg REAL,
    assumed_elimination_rate REAL,
    items_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  `,

  // Aktivní seance je nejvýš jedna. Index je částečný (jen řádky bez `ended_at`) nad
  // konstantním výrazem — unikátnost nad samotným `ended_at` neplatí, protože SQLite
  // považuje NULLy za navzájem různé. Obyčejný unikátní index by tedy nic nehlídal.
  `
  CREATE UNIQUE INDEX sessions_single_active ON sessions ((1)) WHERE ended_at IS NULL;
  `,
]
