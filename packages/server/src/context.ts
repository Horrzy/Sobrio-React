// Autor: Tým / Společné
// Závislosti, které dostávají HTTP moduly od bootstrapu.

import type { Database as SqliteDatabase } from 'better-sqlite3'
import type { EventHub } from './sse'

export type RouteContext = {
  db: SqliteDatabase
  hub: EventHub
}
