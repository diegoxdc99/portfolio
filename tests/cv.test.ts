import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'
import { GET } from '@/app/api/cv/route'
import { GET as getSummary } from '@/app/llms.txt/route'
import { portfolio } from '@/data/portfolio'
import { isTerminal, preferredFormat, preferredLanguage } from '@/lib/cv/negotiate'
import { buildResume } from '@/lib/cv/resume'
import { printResume, wrap } from '@/lib/cv/text'
import { proxy } from '@/proxy'

const SITE = 'https://example.com'
const ask = (path: string, headers: Record<string, string> = {}) => GET(new Request(SITE + path, { headers }))
const visit = (headers: Record<string, string>) => proxy(new NextRequest(SITE, { headers }))

describe('GET /api/cv', () => {
  it('answers with JSON Resume by default', async () => {
    const response = ask('/api/cv?lang=en')
    const resume = await response.json()
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(response.headers.get('content-language')).toBe('en')
    expect(resume.basics.name).toBe(portfolio.basics.name)
    expect(resume.work).toHaveLength(portfolio.experience.length)
  })

  it('answers with text when it is asked for, with color only for a terminal', async () => {
    const plain = await ask('/api/cv?format=text&lang=es').text()
    const colored = await ask('/api/cv?format=text&lang=es', { 'user-agent': 'curl/8.9.1' }).text()
    expect(plain).not.toContain('\x1b[')
    expect(colored).toContain('\x1b[1m')
    expect(colored.replace(/\x1b\[[0-9;]*m/g, '')).toBe(plain)
  })

  it('does not send the same content twice', () => {
    const tag = ask('/api/cv?lang=es').headers.get('etag') ?? ''
    const again = ask('/api/cv?lang=es', { 'if-none-match': tag })
    expect(again.status).toBe(304)
    expect(again.body).toBeNull()
    expect(ask('/api/cv?lang=en', { 'if-none-match': tag }).status).toBe(200)
  })

  it.each([
    ['/api/cv?lang=fr', {}, 400],
    ['/api/cv?format=xml', {}, 406],
    ['/api/cv', { accept: 'image/png' }, 406],
  ])('explains what is wrong with %s', async (path, headers, status) => {
    const response = ask(path, headers)
    expect(response.status).toBe(status)
    expect(response.headers.get('content-type')).toBe('application/problem+json')
    expect(await response.json()).toMatchObject({ status, title: expect.any(String), detail: expect.any(String) })
  })
})

describe('content negotiation', () => {
  it.each([
    ['curl/8.9.1', true],
    ['Wget/1.21', true],
    ['HTTPie/3.2.2', true],
    ['Mozilla/5.0 (X11; Linux x86_64)', false],
  ])('knows whether %s is a terminal', (agent, expected) => {
    expect(isTerminal(new Headers({ 'user-agent': agent }))).toBe(expected)
  })

  it('does not take a request without a name for a terminal', () => {
    expect(isTerminal(new Headers())).toBe(false)
  })

  it.each([
    [{ 'accept-language': 'es-CO,es;q=0.9,en;q=0.8' }, undefined, 'es'],
    [{ 'accept-language': 'fr-FR,en;q=0.7,es;q=0.3' }, undefined, 'en'],
    [{ 'accept-language': 'es' }, 'en', 'en'],
    [{ 'accept-language': 'es' }, 'fr', 'es'],
    [{}, undefined, 'en'],
  ])('chooses the language from %o and the saved %s', (headers, saved, expected) => {
    expect(preferredLanguage(new Headers(headers as Record<string, string>), saved)).toBe(expected)
  })

  it.each([
    ['*/*', 'json'],
    ['application/json', 'json'],
    ['text/plain', 'text'],
    ['image/png', null],
  ])('reads the Accept header %s', (accept, expected) => {
    expect(preferredFormat(new URL(SITE), new Headers({ accept }))).toBe(expected)
  })

  it('prefers what the address says', () => {
    expect(preferredFormat(new URL(`${SITE}?format=text`), new Headers({ accept: 'application/json' }))).toBe('text')
    expect(preferredFormat(new URL(`${SITE}?format=json`), new Headers())).toBe('json')
    expect(preferredFormat(new URL(SITE), new Headers())).toBe('json')
  })
})

describe('proxy', () => {
  it('sends a browser to its language', () => {
    const response = visit({ 'user-agent': 'Mozilla/5.0', 'accept-language': 'es' })
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe(`${SITE}/es`)
    expect(response.headers.get('vary')).toContain('User-Agent')
  })

  it('remembers the chosen language', () => {
    const response = visit({ 'user-agent': 'Mozilla/5.0', 'accept-language': 'es', cookie: 'lang=en' })
    expect(response.headers.get('location')).toBe(`${SITE}/en`)
  })

  it('gives a terminal the CV as text, in its language', () => {
    const response = visit({ 'user-agent': 'curl/8.9.1', 'accept-language': 'es' })
    expect(response.headers.get('x-middleware-rewrite')).toBe(`${SITE}/api/cv`)
    expect(response.headers.get('x-middleware-request-accept')).toBe('text/plain')
    expect(response.headers.get('x-middleware-request-accept-language')).toBe('es')
  })
})

describe('CV as text', () => {
  it('keeps every line inside the terminal', () => {
    for (const lang of ['es', 'en'] as const) {
      const lines = printResume(buildResume(lang), lang, false).split('\n')
      expect(Math.max(...lines.map((line) => line.length))).toBeLessThanOrEqual(78)
    }
  })

  it('aligns the lines of a list under its text', () => {
    expect(wrap('one two three four', '- ', 11)).toBe('- one two\n  three\n  four')
  })

  it('leaves the end open for the current job', () => {
    const [current, previous] = buildResume('es').work
    expect(current).not.toHaveProperty('endDate')
    expect(previous).toHaveProperty('endDate')
    expect(printResume(buildResume('es'), 'es', false)).toContain('07/2024 - Presente')
  })

  it('only lists the tools of a project when they are public', () => {
    const [own, openSource] = buildResume('en').projects
    expect(own).not.toHaveProperty('keywords')
    expect(openSource).toHaveProperty('keywords')
  })

  it('never publishes an email or a phone', () => {
    for (const lang of ['es', 'en'] as const) {
      expect(JSON.stringify(buildResume(lang))).not.toMatch(/[\w.]+@[\w.]+\.\w+|\+57/)
    }
  })
})

describe('GET /llms.txt', () => {
  it('summarizes who he is and links every version of the CV', async () => {
    const text = await getSummary().text()
    expect(text).toMatch(/^# Diego/)
    for (const path of ['/en/cv', '/Diego-Meneses-CV-EN.pdf', '/api/cv?lang=en', '/en/quick', '/es/cv']) {
      expect(text).toContain(path)
    }
  })
})
