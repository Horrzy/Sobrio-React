// Autor: Tým / Společné
// Orientační pásma promile — prahy i české popisky drží kontrakt API a oba klienti.

import { z } from 'zod'

export const alcoholBandIdSchema = z.enum(['below-limit', 'mild', 'moderate', 'strong', 'severe'])
export type AlcoholBandId = z.infer<typeof alcoholBandIdSchema>

export type AlcoholBandDefinition = {
  id: AlcoholBandId
  label: string
  minPromile: number
  maxPromile: number | null
}

// Horní mez pásma je otevřená — hodnota patří už do dalšího pásma.
export const alcoholBands: readonly AlcoholBandDefinition[] = [
  { id: 'below-limit', label: 'Podlimitní', minPromile: 0, maxPromile: 0.5 },
  { id: 'mild', label: 'Mírná', minPromile: 0.5, maxPromile: 1 },
  { id: 'moderate', label: 'Střední', minPromile: 1, maxPromile: 1.5 },
  { id: 'strong', label: 'Silná', minPromile: 1.5, maxPromile: 2 },
  { id: 'severe', label: 'Těžká', minPromile: 2, maxPromile: null },
]

export const bandForPromile = (promile: number): AlcoholBandDefinition =>
  alcoholBands.find((band) => band.maxPromile === null || promile < band.maxPromile) ??
  alcoholBands[alcoholBands.length - 1]!
