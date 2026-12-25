import type { ExperienceItem, Language } from '@/types'

const LOCALES: Record<Language, string> = { es: 'es-CO', en: 'en-US' }

export function formatNumber(value: number, lang: Language): string {
  return value.toLocaleString(LOCALES[lang])
}

/** Rounds down large figures: 82600 becomes "82,6 mil" or "82.6K". */
export function formatCompact(value: number, lang: Language): string {
  return new Intl.NumberFormat(LOCALES[lang], {
    notation: 'compact',
    compactDisplay: lang === 'es' ? 'long' : 'short',
    maximumFractionDigits: 1,
    roundingMode: 'floor',
  }).format(value)
}

export function formatMonth(value: string, lang: Language): string {
  const [year, month] = value.split('-').map(Number)
  if (!month) return String(year)
  const date = new Date(Date.UTC(year, month - 1, 1))
  const name = date.toLocaleDateString(LOCALES[lang], { month: 'short', timeZone: 'UTC' })
  return `${name.replace('.', '')} ${year}`
}

/** "2024-07" becomes "07/2024", the form that hiring systems read best. A year alone stays as it is. */
export function formatNumericMonth(value: string): string {
  return value.split('-').reverse().join('/')
}

/** Number of months since year 0. A year without a month counts from January, or to December. */
function toMonths(value: string | null, edge: 'start' | 'end'): number {
  if (!value) {
    const now = new Date()
    return now.getUTCFullYear() * 12 + now.getUTCMonth()
  }
  const [year, month] = value.split('-').map(Number)
  if (!month) return year * 12 + (edge === 'end' ? 11 : 0)
  return year * 12 + month - 1
}

/** First and last month of the given roles. */
export function monthRange(roles: ExperienceItem[]): { start: number; end: number } {
  return {
    start: Math.min(...roles.map((role) => toMonths(role.start, 'start'))),
    end: Math.max(...roles.map((role) => toMonths(role.end, 'end'))),
  }
}

/** Months covered by the given roles, without counting overlaps twice. */
export function monthsCovered(roles: ExperienceItem[]): number {
  const months = new Set<number>()
  for (const role of roles) {
    const end = toMonths(role.end, 'end')
    for (let month = toMonths(role.start, 'start'); month <= end; month++) months.add(month)
  }
  return months.size
}
