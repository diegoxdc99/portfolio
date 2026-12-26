import { NextResponse, type NextRequest } from 'next/server'
import { isTerminal, preferredLanguage } from '@/lib/cv/negotiate'

/** Sends the bare domain to the language of the visitor. A terminal gets the CV as text. */
export function proxy(request: NextRequest) {
  const lang = preferredLanguage(request.headers, request.cookies.get('lang')?.value)
  const response = isTerminal(request.headers) ? answerTerminal(request, lang) : NextResponse.redirect(new URL(`/${lang}`, request.url))
  response.headers.set('Vary', 'Accept-Language, Cookie, User-Agent')
  return response
}

function answerTerminal(request: NextRequest, lang: string) {
  const headers = new Headers(request.headers)
  headers.set('accept', 'text/plain')
  headers.set('accept-language', lang)
  return NextResponse.rewrite(new URL('/api/cv', request.url), { request: { headers } })
}

export const config = { matcher: '/' }
