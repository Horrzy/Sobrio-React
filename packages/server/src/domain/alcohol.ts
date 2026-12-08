// Autor: Tým / Společné
// Přepočet objemu nápoje na gramy etanolu a energii.

import { ETHANOL_DENSITY, KCAL_PER_GRAM_ETHANOL } from '@sobrio/shared'

export type DrinkAmount = { volumeMl: number; abvPercent: number }

/** A [g] = volumeMl × (abvPercent / 100) × 0,789 */
export function ethanolGrams(drink: DrinkAmount): number {
  return drink.volumeMl * (drink.abvPercent / 100) * ETHANOL_DENSITY
}

export function caloriesForGrams(grams: number): number {
  return grams * KCAL_PER_GRAM_ETHANOL
}

