import { copy } from '@/data/copy'
import { portfolio } from '@/data/portfolio'
import type { ExperienceItem, Language } from '@/types'
import { monthRange, monthsCovered } from './dates'
import type { Bar } from './wall/types'

/** Paid work in software. Roles without a symbol, like teaching, are not counted. */
export const career = portfolio.experience.filter(({ emblem }) => emblem)

/** Stretches of months without pauses, in order. */
function monthSpans(roles: ExperienceItem[]): { start: number; end: number }[] {
  const ranges = roles.map((role) => monthRange([role])).sort((a, b) => a.start - b.start)
  return ranges.reduce<{ start: number; end: number }[]>((spans, range) => {
    const last = spans.at(-1)
    if (last && range.start <= last.end + 1) last.end = Math.max(last.end, range.end)
    else spans.push({ ...range })
    return spans
  }, [])
}

/** The whole career followed by the most used technologies, placed between the first job and today. */
export function buildBars(lang: Language, count: number): Bar[] {
  const t = copy.stack
  const whole = monthRange(career)
  const length = whole.end - whole.start + 1

  const buildBar = (name: string, roles: ExperienceItem[]) => {
    const months = monthsCovered(roles)
    const { start, end } = monthRange(roles)
    const years = Math.floor(months / 12)
    return {
      name,
      months,
      from: (start - whole.start) / length,
      to: (end + 1 - whole.start) / length,
      spans: monthSpans(roles).map((span) => ({
        from: (span.start - whole.start) / length,
        to: (span.end + 1 - whole.start) / length,
      })),
      time: `${years} ${years === 1 ? t.year[lang] : t.years[lang]}`,
      isCurrent: roles.some((role) => role.end === null),
    }
  }

  const technologies = portfolio.techStack
    .flatMap(({ keywords }) => keywords)
    .map((name) => ({ name, roles: career.filter(({ tech }) => tech.includes(name)) }))
    .filter(({ roles }) => roles.length)
    .map(({ name, roles }) => buildBar(name, roles))
    .filter(({ months }) => months >= 12)
    .sort((a, b) => b.months - a.months)
    .slice(0, count)

  return [buildBar(t.career[lang], career), ...technologies].map(({ name, from, to, spans, time, isCurrent }) => {
    return { name, from, to, spans, time, isCurrent }
  })
}

/** Marks of the even years, placed between the first job and today. */
export function careerYears(): { year: number; at: number }[] {
  const { start, end } = monthRange(career)
  const years = Array.from({ length: Math.floor(end / 12) - Math.floor(start / 12) }, (_, i) => Math.floor(start / 12) + 1 + i)
  return years.filter((year) => year % 2 === 0).map((year) => ({ year, at: (year * 12 - start) / (end - start + 1) }))
}
