import type { Locale } from './locale'
import type { Unit } from './weight'

function remember<T>(make: (locale: Locale) => T) {
  const made = new Map<Locale, T>()
  return (locale: Locale): T => {
    const known = made.get(locale)
    if (known) return known
    const fresh = make(locale)
    made.set(locale, fresh)
    return fresh
  }
}

const dates = (options: Intl.DateTimeFormatOptions) => {
  const format = remember((locale) => new Intl.DateTimeFormat(locale, options))
  return (date: Date, locale: Locale) => format(locale).format(date)
}

const numbers = remember((locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }))
const spans = remember((locale) => new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' }))
const monthAndYear = dates({ month: 'long', year: 'numeric', timeZone: 'UTC' })

export const dayAndMonth = dates({ day: 'numeric', month: 'long' })
export const shortMonth = dates({ month: 'short' })
export const weekday = dates({ weekday: 'long' })
export const weekdayLetter = dates({ weekday: 'narrow' })

export const time = dates({ hour: '2-digit', minute: '2-digit' })
export const number = (value: number, locale: Locale) => numbers(locale).format(value)

export const weight = (value: number, unit: Unit, locale: Locale) => `${number(value, locale)} ${unit}`

const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
]

export function ago(iso: string, locale: Locale, now = Date.now()): string {
  const seconds = Math.min(0, (Date.parse(iso) - now) / 1000)
  const format = spans(locale)
  for (const [unit, size] of STEPS) {
    if (-seconds >= size) return format.format(Math.trunc(seconds / size), unit)
  }
  return format.format(0, 'second')
}

export const month = (iso: string, locale: Locale) => monthAndYear(new Date(iso), locale)

export function clock(milliseconds: number): string {
  const total = Math.max(0, Math.floor(milliseconds / 1000))
  const parts = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
  return parts
    .slice(parts[0] ? 0 : 1)
    .map((part, index) => (index ? String(part).padStart(2, '0') : String(part)))
    .join(':')
}
