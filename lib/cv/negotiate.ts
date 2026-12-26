import { isLanguage, type Language } from '@/types'

export type ResumeFormat = 'json' | 'text'

/** Programs that print what they receive, so a web page is of no use to them. */
export function isTerminal(headers: Headers): boolean {
  return /^(curl|wget|httpie|xh)\b/i.test(headers.get('user-agent') ?? '')
}

/** The saved language, then the ones of the browser in its order, then English. */
export function preferredLanguage(headers: Headers, saved?: string): Language {
  if (saved && isLanguage(saved)) return saved
  const codes = (headers.get('accept-language') ?? '')
    .split(',')
    .map((entry) => entry.trim().slice(0, 2).toLowerCase())
  return codes.find(isLanguage) ?? 'en'
}

/** Asked in the address, or in the Accept header. JSON when nothing is said. */
export function preferredFormat(url: URL, headers: Headers): ResumeFormat | null {
  const asked = url.searchParams.get('format')
  if (asked) return asked === 'json' || asked === 'text' ? asked : null
  const accept = headers.get('accept') ?? '*/*'
  if (/application\/json|\*\/\*|application\/\*/.test(accept)) return 'json'
  return accept.includes('text/') ? 'text' : null
}
