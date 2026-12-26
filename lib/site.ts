import type { Metadata } from 'next'
import { copy } from '@/data/copy'
import { portfolio } from '@/data/portfolio'
import { LANGUAGES, type Language } from '@/types'

const host = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'localhost:3000'

export const siteUrl = host.startsWith('http')
  ? host
  : `${host.startsWith('localhost') ? 'http' : 'https'}://${host}`

/** File made by `pnpm cv` from the CV page. */
export const cvFile = (lang: Language) => `/Diego-Meneses-CV-${lang.toUpperCase()}.pdf`

export function buildMetadata(lang: Language, page: '' | '/cv' | '/quick'): Metadata {
  const title = page === '/cv' ? copy.meta.cvTitle[lang] : copy.meta.title[lang]
  const description = copy.meta.description[lang]
  const languages = Object.fromEntries(LANGUAGES.map((code) => [code, `/${code}${page}`]))
  const image = { url: `/og-${lang}.jpg`, width: 1200, height: 630, alt: copy.meta.title[lang] }

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    alternates: { canonical: `/${lang}${page}`, languages },
    openGraph: { type: 'website', locale: lang, title, description, url: `/${lang}${page}`, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  }
}

export function buildPersonSchema(lang: Language) {
  const { basics, social, techStack } = portfolio
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: basics.name,
    jobTitle: basics.headline[lang],
    url: `${siteUrl}/${lang}`,
    worksFor: { '@type': 'Organization', name: 'Globant' },
    address: { '@type': 'PostalAddress', addressCountry: 'CO' },
    knowsAbout: techStack.flatMap((group) => group.keywords),
    sameAs: social.map((link) => link.href),
  }
}
