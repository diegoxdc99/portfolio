import { createHash } from 'node:crypto'
import { isTerminal, preferredFormat, preferredLanguage } from '@/lib/cv/negotiate'
import { buildResume } from '@/lib/cv/resume'
import { printResume } from '@/lib/cv/text'
import { isLanguage } from '@/types'

const HEADERS = {
  // It only changes with a new version of the site.
  'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400',
  Vary: 'Accept, Accept-Language, User-Agent',
}

/** Errors follow RFC 9457, so a program can read them too. */
function problem(status: number, title: string, detail: string): Response {
  return Response.json({ title, status, detail }, { status, headers: { 'Content-Type': 'application/problem+json' } })
}

/**
 * The CV for programs: JSON Resume by default, or plain text.
 *   curl -L diegomeneses.dev
 *   curl https://diegomeneses.dev/api/cv?lang=es
 */
export function GET(request: Request): Response {
  const url = new URL(request.url)
  const { headers } = request
  const lang = url.searchParams.get('lang') ?? preferredLanguage(headers)
  if (!isLanguage(lang)) return problem(400, 'Unknown language', 'Use lang=es or lang=en.')
  const format = preferredFormat(url, headers)
  if (!format) return problem(406, 'Unknown format', 'Use format=json or format=text.')

  const resume = buildResume(lang)
  const isText = format === 'text'
  const body = isText ? `${printResume(resume, lang, isTerminal(headers))}\n` : JSON.stringify(resume, null, 2)
  const tag = `"${createHash('sha256').update(body).digest('base64url').slice(0, 22)}"`
  if (headers.get('if-none-match')?.includes(tag)) return new Response(null, { status: 304, headers: { ...HEADERS, ETag: tag } })

  return new Response(body, {
    headers: {
      ...HEADERS,
      ETag: tag,
      'Content-Language': lang,
      'Content-Type': isText ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    },
  })
}
