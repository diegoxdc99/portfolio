import { NextResponse, type NextRequest } from 'next/server'
import { isLanguage, type Language } from '@/types'

function preferredLanguage(request: NextRequest): Language {
  const saved = request.cookies.get('lang')?.value
  if (saved && isLanguage(saved)) return saved
  const accepted = request.headers.get('accept-language') ?? ''
  const codes = accepted.split(',').map((entry) => entry.trim().slice(0, 2).toLowerCase())
  return codes.find(isLanguage) ?? 'en'
}

/** Sends the bare domain to the visitor's language. */
export function proxy(request: NextRequest) {
  const response = NextResponse.redirect(new URL(`/${preferredLanguage(request)}`, request.url))
  response.headers.set('Vary', 'Accept-Language, Cookie')
  return response
}

export const config = { matcher: '/' }
