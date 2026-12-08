// Autor: Tým / Společné
// Fyzikální a výpočetní konstanty sdílené serverem i klienty.

import type { Sex } from './entities'

/** Hustota ethanolu v g/ml. */
export const ETHANOL_DENSITY = 0.789

/** Energetická hodnota ethanolu v kcal/g. */
export const KCAL_PER_GRAM_ETHANOL = 7

/** Widmarkův koeficient podle pohlaví. */
export const WIDMARK_R: Record<Sex, number> = { m: 0.68, f: 0.55, x: 0.61 }

export const DEFAULT_ELIMINATION_RATE_PER_HOUR = 0.15
export const MIN_ELIMINATION_RATE_PER_HOUR = 0.1
export const MAX_ELIMINATION_RATE_PER_HOUR = 0.2

export const DEFAULT_ABSORPTION_MINUTES = 30
export const MIN_ABSORPTION_MINUTES = 10
export const MAX_ABSORPTION_MINUTES = 120

/** Meze horizontu predikce, aby odpověď zůstala rozumně velká. */
export const DEFAULT_HORIZON_HOURS = 6
export const MAX_HORIZON_HOURS = 48
export const DEFAULT_HISTORY_HOURS = 6
export const MAX_HISTORY_HOURS = 24

/** Nejvýše tolik bodů křivky vrátí server; při delším okně se krok prodlužuje. */
export const MAX_CURVE_POINTS = 1500

/** Po tolika hodinách se hledání času do střízlivosti vzdá (null). */
export const SOBER_SEARCH_LIMIT_HOURS = 72
