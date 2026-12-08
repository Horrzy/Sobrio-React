// Autor: Tým / Společné
// Práce s časovými pásmy — denní a týdenní hranice musí sedět na místní čas uživatele.

const DAY_MS = 86_400_000

export type CivilDate = { year: number; month: number; day: number }
export type CivilDateTime = CivilDate & { hour: number; minute: number; second: number }

/** Pásmo z `SOBRIO_TZ`, jinak pásmo serveru. */
export function resolveTimeZone(): string {
  return process.env.SOBRIO_TZ ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC'
}

const formatters = new Map<string, Intl.DateTimeFormat>()

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    formatters.set(timeZone, formatter)
  }
  return formatter
}

export function civilDateTimeAt(ms: number, timeZone: string): CivilDateTime {
  const parts = formatterFor(timeZone).formatToParts(new Date(ms))
  const pick = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((part) => part.type === type)?.value ?? 0)
  return {
    year: pick('year'),
    month: pick('month'),
    day: pick('day'),
    hour: pick('hour'),
    minute: pick('minute'),
    second: pick('second'),
  }
}

/** Posun pásma v daném okamžiku (kladný východně od UTC). */
function zoneOffsetMs(ms: number, timeZone: string): number {
  const civil = civilDateTimeAt(ms, timeZone)
  const asUtc = Date.UTC(
    civil.year,
    civil.month - 1,
    civil.day,
    civil.hour,
    civil.minute,
    civil.second,
  )
  return asUtc - Math.floor(ms / 1000) * 1000
}

/** Místní čas (souřadnice v pásmu) → UTC milisekundy. Dvě iterace kvůli přechodům času. */
export function zonedTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string,
): number {
  const localMs = Date.UTC(year, month - 1, day, hour, minute)
  const firstGuess = localMs - zoneOffsetMs(localMs, timeZone)
  return localMs - zoneOffsetMs(firstGuess, timeZone)
}

export function startOfZonedDay(ms: number, timeZone: string): number {
  const civil = civilDateTimeAt(ms, timeZone)
  return zonedTimeToUtc(civil.year, civil.month, civil.day, 0, 0, timeZone)
}

/** Pondělí místního týdne obsahujícího daný okamžik. */
export function startOfZonedWeek(ms: number, timeZone: string): number {
  const civil = civilDateTimeAt(ms, timeZone)
  const calendar = Date.UTC(civil.year, civil.month - 1, civil.day)
  const weekday = new Date(calendar).getUTCDay()
  const monday = calendar - ((weekday + 6) % 7) * DAY_MS
  const date = new Date(monday)
  return zonedTimeToUtc(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), 0, 0, timeZone)
}

/** Posun o kalendářní dny v místním čase (přechod času neposune hodinu). */
export function addZonedDays(ms: number, days: number, timeZone: string): number {
  const civil = civilDateTimeAt(ms, timeZone)
  const target = new Date(Date.UTC(civil.year, civil.month - 1, civil.day + days))
  return zonedTimeToUtc(
    target.getUTCFullYear(),
    target.getUTCMonth() + 1,
    target.getUTCDate(),
    0,
    0,
    timeZone,
  )
}

export function civilDateKey(ms: number, timeZone: string): string {
  const civil = civilDateTimeAt(ms, timeZone)
  return `${civil.year}-${String(civil.month).padStart(2, '0')}-${String(civil.day).padStart(2, '0')}`
}

/** Číslo ISO týdne (pondělí–nedělě) a jeho rok pro daný okamžik. */
export function isoWeekOf(ms: number, timeZone: string): { isoYear: number; isoWeek: number } {
  const civil = civilDateTimeAt(ms, timeZone)
  const calendar = Date.UTC(civil.year, civil.month - 1, civil.day)
  const weekday = (new Date(calendar).getUTCDay() + 6) % 7
  const thursday = calendar + (3 - weekday) * DAY_MS
  const isoYear = new Date(thursday).getUTCFullYear()
  const firstThursday = Date.UTC(isoYear, 0, 1)
  const isoWeek = Math.floor((thursday - firstThursday) / (7 * DAY_MS)) + 1
  return { isoYear, isoWeek }
}
