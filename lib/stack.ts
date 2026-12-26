import { copy, techName } from '@/data/copy'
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

/** Stretch of a technology, or of the whole career, placed between the first job and today. */
function buildBar(name: string, roles: ExperienceItem[], lang: Language): Bar & { months: number } {
  const whole = monthRange(career)
  const length = whole.end - whole.start + 1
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
    time: `${years} ${years === 1 ? copy.stack.year[lang] : copy.stack.years[lang]}`,
    isCurrent: roles.some((role) => role.end === null),
  }
}

/** Technologies used for a year or more in a job, the most used first. */
function technologyBars(names: string[], lang: Language) {
  return names
    .map((name) => ({ name, roles: career.filter(({ tech }) => tech.includes(name)) }))
    .filter(({ roles }) => roles.length)
    .map(({ name, roles }) => buildBar(techName(name, lang), roles, lang))
    .filter(({ months }) => months >= 12)
    .sort((a, b) => b.months - a.months)
}

/** The whole career followed by the most used technologies. */
export function buildBars(lang: Language, count: number): Bar[] {
  const technologies = technologyBars(portfolio.techStack.flatMap(({ keywords }) => keywords), lang)
  return [buildBar(copy.stack.career[lang], career, lang), ...technologies.slice(0, count)].map(
    ({ name, from, to, spans, time, isCurrent }) => ({ name, from, to, spans, time, isCurrent }),
  )
}

/** Every skill by category, the most used first. Those without years in a job go last and have no time. */
export function buildSkills(lang: Language): { id: string; name: string; skills: { name: string; time?: string }[] }[] {
  return portfolio.techStack.map(({ id, name, keywords }) => {
    const known = technologyBars(keywords, lang).map((bar) => ({ name: bar.name, time: bar.time }))
    const others = keywords.map((keyword) => techName(keyword, lang)).filter((keyword) => !known.some((skill) => skill.name === keyword))
    return { id, name: name[lang], skills: [...known, ...others.map((keyword) => ({ name: keyword }))] }
  })
}

/** Marks of the even years, placed between the first job and today. */
export function careerYears(): { year: number; at: number }[] {
  const { start, end } = monthRange(career)
  const years = Array.from({ length: Math.floor(end / 12) - Math.floor(start / 12) }, (_, i) => Math.floor(start / 12) + 1 + i)
  return years.filter((year) => year % 2 === 0).map((year) => ({ year, at: (year * 12 - start) / (end - start + 1) }))
}
