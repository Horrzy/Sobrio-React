// Autor: Tým / Společné
// Agregace spotřeby po dnech a ISO týdnech, trendy, limity a série dnů.

import {
  KCAL_PER_GRAM_ETHANOL,
  type DayStat,
  type StatsSummary,
  type UserProfile,
  type WeeklyBucket,
  type WeeklyStats,
} from '@sobrio/shared'
import {
  addZonedDays,
  civilDateKey,
  isoWeekOf,
  startOfZonedDay,
  startOfZonedWeek,
} from './time'

export type StatsEntry = { at: number; grams: number }

/** Výchozí okno a strop rozsahu; delší dotaz se ve vrstvě API zkracuje od `to` zpět. */
export const DEFAULT_STATS_DAYS = 84
export const MAX_STATS_DAYS = 728

// Pojistka proti nekonečné smyčce. Rozsah se rozpadá od `from` na místní půlnoci
// a místní pondělky, takže 728denní okno vyrobí až o den víc; bez rezervy by se
// tiše zahodily nejnovější dny či týdny.
const ZONED_DAYS_GUARD = MAX_STATS_DAYS + 2
const WEEK_BUCKETS_GUARD = Math.ceil(MAX_STATS_DAYS / 7) + 2

type Totals = { grams: number; drinks: number }
type Limits = Pick<UserProfile, 'weeklyAlcoholLimitGrams' | 'soberDaysTargetPerWeek'>

/**
 * Evidence seřazená podle času s prefixovými součty — rozsahové dotazy pak
 * neprocházejí celou historii a denní agregace staví na jednom průchodu.
 */
export type StatsIndex = {
  sorted: readonly StatsEntry[]
  prefixGrams: readonly number[]
  prefixDrinks: readonly number[]
}

export function buildStatsIndex(entries: readonly StatsEntry[]): StatsIndex {
  const sorted = entries
    .filter((entry) => Number.isFinite(entry.at))
    .sort((left, right) => left.at - right.at)
  const prefixGrams = new Array<number>(sorted.length + 1).fill(0)
  const prefixDrinks = new Array<number>(sorted.length + 1).fill(0)
  for (let index = 0; index < sorted.length; index += 1) {
    const entry = sorted[index]!
    prefixGrams[index + 1] = (prefixGrams[index] ?? 0) + entry.grams
    prefixDrinks[index + 1] = (prefixDrinks[index] ?? 0) + 1
  }
  return { sorted, prefixGrams, prefixDrinks }
}

/** Denní součty podle místního data; klíč `YYYY-MM-DD`. */
export function dateTotals(index: StatsIndex, timeZone: string): Map<string, Totals> {
  const totals = new Map<string, Totals>()
  for (const entry of index.sorted) {
    const key = civilDateKey(entry.at, timeZone)
    const current = totals.get(key) ?? { grams: 0, drinks: 0 }
    current.grams += entry.grams
    current.drinks += 1
    totals.set(key, current)
  }
  return totals
}

/** Index prvního záznamu s `at >= boundary` (binární půlení). */
function lowerBound(sorted: readonly StatsEntry[], boundary: number): number {
  let low = 0
  let high = sorted.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (sorted[middle]!.at < boundary) low = middle + 1
    else high = middle
  }
  return low
}

function rangeTotals(index: StatsIndex, from: number, to: number): Totals {
  const start = lowerBound(index.sorted, from)
  const end = lowerBound(index.sorted, to)
  return {
    grams: (index.prefixGrams[end] ?? 0) - (index.prefixGrams[start] ?? 0),
    drinks: (index.prefixDrinks[end] ?? 0) - (index.prefixDrinks[start] ?? 0),
  }
}

/** Místní půlnoci od `from` do `to`, nejvýš `limit` dnů. */
function zonedDays(from: number, to: number, timeZone: string, limit: number): number[] {
  const days: number[] = []
  for (
    let day = startOfZonedDay(from, timeZone);
    day < to && days.length < limit;
    day = addZonedDays(day, 1, timeZone)
  ) {
    days.push(day)
  }
  return days
}

export function dailyStats(
  index: StatsIndex,
  totalsByDate: ReadonlyMap<string, Totals>,
  from: number,
  to: number,
  timeZone: string,
): DayStat[] {
  return zonedDays(from, to, timeZone, ZONED_DAYS_GUARD).map((day) => {
    const totals = totalsByDate.get(civilDateKey(day, timeZone)) ?? { grams: 0, drinks: 0 }
    return {
      date: civilDateKey(day, timeZone),
      grams: totals.grams,
      calories: totals.grams * KCAL_PER_GRAM_ETHANOL,
      drinks: totals.drinks,
      sober: totals.drinks === 0,
    }
  })
}

export function weeklyBuckets(
  index: StatsIndex,
  totalsByDate: ReadonlyMap<string, Totals>,
  from: number,
  to: number,
  profile: Limits,
  timeZone: string,
): WeeklyBucket[] {
  const buckets: WeeklyBucket[] = []
  const limit = profile.weeklyAlcoholLimitGrams
  const target = profile.soberDaysTargetPerWeek

  for (
    let weekStart = startOfZonedWeek(from, timeZone);
    weekStart < to && buckets.length < WEEK_BUCKETS_GUARD;
    weekStart = addZonedDays(weekStart, 7, timeZone)
  ) {
    const naturalEnd = addZonedDays(weekStart, 7, timeZone)
    const bucketFrom = Math.max(weekStart, from)
    const bucketTo = Math.min(naturalEnd, to)
    const totals = rangeTotals(index, bucketFrom, bucketTo)
    const previous = rangeTotals(index, addZonedDays(weekStart, -7, timeZone), weekStart)

    // U běžícího týdne se počítají jen dny, které už nastaly.
    const days = zonedDays(bucketFrom, bucketTo, timeZone, 7)
    const drinkingDays = days.filter((day) =>
      totalsByDate.has(civilDateKey(day, timeZone)),
    ).length
    const soberDays = days.length - drinkingDays
    const { isoYear, isoWeek } = isoWeekOf(weekStart, timeZone)

    buckets.push({
      weekStart: civilDateKey(weekStart, timeZone),
      isoWeek,
      isoYear,
      from: new Date(bucketFrom).toISOString(),
      to: new Date(bucketTo).toISOString(),
      grams: totals.grams,
      calories: totals.grams * KCAL_PER_GRAM_ETHANOL,
      drinks: totals.drinks,
      drinkingDays,
      soberDays,
      weeklyLimitGrams: limit,
      limitUsagePercent: limit === null ? null : (totals.grams / limit) * 100,
      limitExceeded: limit === null ? null : totals.grams > limit,
      soberDaysTarget: target,
      soberDaysTargetMet: target === null ? null : soberDays >= target,
      trend: {
        direction:
          totals.grams > previous.grams ? 'up' : totals.grams < previous.grams ? 'down' : 'flat',
        gramsDelta: totals.grams - previous.grams,
        drinksDelta: totals.drinks - previous.drinks,
        previousGrams: previous.grams,
        previousDrinks: previous.drinks,
      },
    })
  }

  return buckets
}

/** Počet po sobě jdoucích dnů od dneška zpět, které splňují predikát. */
function currentStreak(
  index: StatsIndex,
  totalsByDate: ReadonlyMap<string, Totals>,
  todayStart: number,
  timeZone: string,
  matches: (drinks: number) => boolean,
): number {
  const firstEntry = index.sorted[0]
  if (!firstEntry) return 0
  const firstDay = startOfZonedDay(firstEntry.at, timeZone)

  let count = 0
  for (
    let day = todayStart;
    day >= firstDay && matches(totalsByDate.get(civilDateKey(day, timeZone))?.drinks ?? 0);
    day = addZonedDays(day, -1, timeZone)
  ) {
    count += 1
  }
  return count
}

export function statsSummary(
  index: StatsIndex,
  sessionCount: number,
  profile: Limits,
  now: number,
  timeZone: string,
): StatsSummary {
  const totalsByDate = dateTotals(index, timeZone)
  const total = rangeTotals(index, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)
  const firstEntry = index.sorted[0] ?? null

  const currentWeekStart = startOfZonedWeek(now, timeZone)
  let weeksSinceFirst = 1
  if (firstEntry) {
    for (
      let week = startOfZonedWeek(firstEntry.at, timeZone);
      week < currentWeekStart;
      week = addZonedDays(week, 7, timeZone)
    ) {
      weeksSinceFirst += 1
    }
  }

  const recentWeeks = weeklyBuckets(
    index,
    totalsByDate,
    addZonedDays(currentWeekStart, -7 * 7, timeZone),
    now,
    profile,
    timeZone,
  )
  const currentWeek = recentWeeks[recentWeeks.length - 1]
  if (!currentWeek) throw new Error('Chybí aktuální týden ve statistikách.')

  return {
    timeZone,
    firstEntryAt: firstEntry ? new Date(firstEntry.at).toISOString() : null,
    totals: {
      grams: total.grams,
      calories: total.grams * KCAL_PER_GRAM_ETHANOL,
      drinks: total.drinks,
      sessions: sessionCount,
      drinkingDays: totalsByDate.size,
    },
    averages: {
      gramsPerWeek: total.grams / weeksSinceFirst,
      drinksPerWeek: total.drinks / weeksSinceFirst,
      gramsPerDrinkingDay: totalsByDate.size === 0 ? 0 : total.grams / totalsByDate.size,
    },
    currentWeek,
    recentWeeks,
    streaks: {
      soberDays: currentStreak(
        index,
        totalsByDate,
        startOfZonedDay(now, timeZone),
        timeZone,
        (drinks) => drinks === 0,
      ),
      drinkingDays: currentStreak(
        index,
        totalsByDate,
        startOfZonedDay(now, timeZone),
        timeZone,
        (drinks) => drinks > 0,
      ),
    },
  }
}

export function weeklyStats(
  index: StatsIndex,
  from: number,
  to: number,
  profile: Limits,
  timeZone: string,
): WeeklyStats {
  const totalsByDate = dateTotals(index, timeZone)
  const days = dailyStats(index, totalsByDate, from, to, timeZone)
  const total = rangeTotals(index, from, to)
  return {
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
    timeZone,
    days,
    weeks: weeklyBuckets(index, totalsByDate, from, to, profile, timeZone),
    totals: {
      grams: total.grams,
      calories: total.grams * KCAL_PER_GRAM_ETHANOL,
      drinks: total.drinks,
      drinkingDays: days.filter((day) => day.drinks > 0).length,
      soberDays: days.filter((day) => day.sober).length,
    },
  }
}
