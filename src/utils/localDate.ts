const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

/** `YYYY-MM-DD` in the visitor's own time zone (unlike `toISOString`, which is UTC). */
export function toDateKey(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, '0')
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Parse a `YYYY-MM-DD` key as local midnight; `null` for malformed or impossible dates. */
export function parseDateKey(key: string): Date | null {
  const match = DATE_KEY_PATTERN.exec(key)
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return toDateKey(date) === key ? date : null
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

/** Whole calendar days from `from` to `to`; DST-safe because it compares UTC day numbers. */
export function daysBetween(from: Date, to: Date): number {
  const dayNumber = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000
  return dayNumber(to) - dayNumber(from)
}
