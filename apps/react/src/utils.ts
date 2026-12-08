// Autor: Jan Raška
// Pomocne funkce pro praci s casem a detekci dotykove obrazovky.

export function formatDuration(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return '—'
  if (minutes <= 0) return 'teď'

  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `za ~${m} min`
  return m === 0 ? `za ~${h} h` : `za ~${h} h ${m} min`
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString([], {
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Prevede ISO cas na format HH:MM pro HTML <input type="time">
export function toTimeInputValue(iso: string): string {
  const date = new Date(iso)
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

// Zmeni jen hodiny a minuty v puvodnim datu drinku
export function applyTimeInputToIso(baseIso: string, hhmm: string): string {
  const [rawH, rawM] = hhmm.split(':')
  const h = Number(rawH)
  const m = Number(rawM)
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return baseIso
  }

  const date = new Date(baseIso)
  date.setHours(h, m, 0, 0)
  return date.toISOString()
}

export function shiftIsoMinutes(iso: string, deltaMinutes: number): string {
  const shifted = new Date(Date.parse(iso) + deltaMinutes * 60_000)
  return shifted.toISOString()
}

// Na mobilu bez mysi staci pro otevreni inline editoru jedno klepnuti
export function isTouchDevice(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches
}
