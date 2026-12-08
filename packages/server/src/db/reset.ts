// Autor: Tým / Společné
// Reset databáze: smaže soubor a znovu založí schéma se seedem.

import { rmSync } from 'node:fs'
import { databasePath, openDatabase } from './index'

const path = databasePath()

if (path !== ':memory:') {
  for (const suffix of ['', '-wal', '-shm']) {
    rmSync(`${path}${suffix}`, { force: true })
  }
}

const db = openDatabase(path)
db.close()

process.stdout.write(`Databáze připravena: ${path}\n`)
