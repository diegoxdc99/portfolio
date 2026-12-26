import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { copy, pick, techList } from '@/data/copy'
import { journeyCopy, responseTime } from '@/data/journey'
import { portfolio } from '@/data/portfolio'
import { formatCompact, formatMonth, formatNumber, formatNumericMonth, monthRange, monthsCovered } from '@/lib/dates'
import { buildMetadata, buildPersonSchema, cvFile } from '@/lib/site'
import { buildBars, buildSkills, career, careerYears } from '@/lib/stack'
import { isLanguage, type ExperienceItem } from '@/types'

const file = (path: string) => existsSync(join(import.meta.dirname, '../public', path))
const role = (start: string, end: string | null, tech: string[] = []) => ({ start, end, tech }) as unknown as ExperienceItem

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-26T12:00:00Z') })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('dates', () => {
  it('writes months in each language', () => {
    expect(formatMonth('2024-07', 'es')).toBe('jul 2024')
    expect(formatMonth('2024-07', 'en')).toBe('Jul 2024')
    expect(formatMonth('2010', 'es')).toBe('2010')
    expect(formatNumericMonth('2024-07')).toBe('07/2024')
  })

  it('shortens large numbers without rounding up', () => {
    expect(formatCompact(82_690, 'en')).toBe('82.6K')
    expect(formatCompact(2_900_000, 'es')).toBe('2,9 millones')
    expect(formatNumber(1234567, 'en')).toBe('1,234,567')
  })

  it('counts a month once even when two jobs share it', () => {
    expect(monthsCovered([role('2022-01', '2022-03'), role('2022-03', '2022-04')])).toBe(4)
  })

  it('counts whole years when the month is unknown, and up to today for the current job', () => {
    expect(monthsCovered([role('2010', '2011')])).toBe(24)
    expect(monthsCovered([role('2026-11', null)])).toBe(2)
    expect(monthRange([role('2020-01', '2020-02'), role('2019-05', null)])).toEqual({ start: 2019 * 12 + 4, end: 2026 * 12 + 11 })
  })
})

describe('technologies', () => {
  it('never claims more than the jobs show', () => {
    const [whole, ...technologies] = buildBars('es', 9)
    expect(whole).toMatchObject({ name: copy.stack.career.es, from: 0, to: 1, time: '10 años', isCurrent: true })
    expect(technologies).toHaveLength(9)
    for (const { from, to, spans } of technologies) {
      expect(from).toBeGreaterThan(0)
      expect(to).toBeLessThanOrEqual(1)
      expect(spans[0].from).toBe(from)
      expect(spans.at(-1)?.to).toBe(to)
    }
  })

  it('shows the pauses between jobs', () => {
    const sql = buildBars('en', 20).find(({ name }) => name === 'SQL')
    expect(sql).toMatchObject({ isCurrent: false, time: '2 years' })
    expect(sql?.spans).toHaveLength(2)
  })

  it('leaves without years what was used for less than one', () => {
    const skills = buildSkills('en').flatMap((group) => group.skills)
    expect(skills.find(({ name }) => name === 'Node.js')?.time).toBe('8 years')
    expect(skills.find(({ name }) => name === 'Docker')?.time).toBe('1 year')
    expect(skills.find(({ name }) => name === 'CI/CD')).toEqual({ name: 'CI/CD' })
  })

  it('uses the name of each language', () => {
    const names = (lang: 'es' | 'en') => buildSkills(lang).flatMap(({ skills }) => skills.map(({ name }) => name))
    expect(names('es')).toContain('Microservicios')
    expect(names('es')).not.toContain('Microservices')
    expect(names('en')).toContain('Microservices')
    expect(techList(['Node.js', 'Microservices'], 'es')).toBe('Node.js, Microservicios')
  })

  it('marks the even years inside the career', () => {
    const years = careerYears()
    expect(years.map(({ year }) => year)).toEqual([2018, 2020, 2022, 2024, 2026])
    expect(years.every(({ at }) => at > 0 && at < 1)).toBe(true)
  })
})

describe('content', () => {
  it('has every job in order, with one current job', () => {
    const starts = portfolio.experience.map(({ start }) => start)
    expect(starts).toEqual([...starts].sort())
    expect(portfolio.experience.filter(({ end }) => end === null)).toHaveLength(1)
    expect(career.every(({ emblem }) => emblem)).toBe(true)
  })

  it('has the files of every clip, both CV and the images for social networks', () => {
    for (const { id } of portfolio.project.clips) {
      const files = ['.mp4', '.webp', '-sound.webp'].map((end) => file(`project/${id}${end}`))
      expect([id, ...files]).toEqual([id, true, true, true])
    }
    for (const lang of ['es', 'en'] as const) expect([file(cvFile(lang)), file(`og-${lang}.jpg`)]).toEqual([true, true])
  })

  it('says what the system of DespieceTech does, and nothing about how', () => {
    const { project } = portfolio
    expect(Object.keys(project).sort()).toEqual(['clips', 'description', 'href', 'name', 'status', 'tech'])
    expect(project.tech).toEqual([])
  })

  it('has both languages for every text', () => {
    expect(Object.values(journeyCopy('es')).every(Boolean)).toBe(true)
    expect(Object.keys(journeyCopy('en'))).toEqual(Object.keys(journeyCopy('es')))
    expect(pick('nav', 'en').cv).toBe('CV')
    expect([isLanguage('es'), isLanguage('fr')]).toEqual([true, false])
  })

  it('tells how long the server took', () => {
    expect(responseTime(83.6, 'es')).toBe('El servidor respondió tu visita en 84 ms.')
    expect(responseTime(0.2, 'en')).toBe('The server answered your visit in 1 ms.')
  })
})

describe('search engines', () => {
  it('describes each page and links its other language', () => {
    expect(buildMetadata('es', '/cv')).toMatchObject({
      title: copy.meta.cvTitle.es,
      alternates: { canonical: '/es/cv', languages: { es: '/es/cv', en: '/en/cv' } },
    })
    expect(buildMetadata('en', '').title).toBe(copy.meta.title.en)
    expect(buildPersonSchema('en')).toMatchObject({ '@type': 'Person', jobTitle: portfolio.basics.headline.en })
  })

  it.each([
    [{ NEXT_PUBLIC_SITE_URL: 'https://a.dev' }, 'https://a.dev'],
    [{ VERCEL_PROJECT_PRODUCTION_URL: 'b.dev' }, 'https://b.dev'],
    [{}, 'http://localhost:3000'],
  ])('knows its address from %o', async (variables, expected) => {
    vi.resetModules()
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', undefined)
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', undefined)
    for (const [name, value] of Object.entries(variables)) vi.stubEnv(name, value)
    expect((await import('@/lib/site')).siteUrl).toBe(expected)
    vi.unstubAllEnvs()
  })
})
