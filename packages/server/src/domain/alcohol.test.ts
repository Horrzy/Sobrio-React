// Autor: Tým / Společné
// Přepočet objemu na etanol a energii — základ celého odhadu.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { caloriesForGrams, ethanolGrams } from './alcohol'

test('půllitr piva 5 % má 19,725 g etanolu', () => {
  assert.equal(ethanolGrams({ volumeMl: 500, abvPercent: 5 }), 500 * 0.05 * 0.789)
  assert.equal(ethanolGrams({ volumeMl: 500, abvPercent: 5 }), 19.725)
})

test('nealko nápoj nemá žádný etanol ani kalorie', () => {
  assert.equal(ethanolGrams({ volumeMl: 330, abvPercent: 0 }), 0)
  assert.equal(caloriesForGrams(0), 0)
})

test('kalorie odpovídají 7 kcal na gram etanolu', () => {
  assert.equal(caloriesForGrams(10), 70)
  assert.equal(caloriesForGrams(ethanolGrams({ volumeMl: 500, abvPercent: 5 })), 19.725 * 7)
})
