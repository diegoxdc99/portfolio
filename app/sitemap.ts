import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'
import { LANGUAGES } from '@/types'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/quick', '/cv'].flatMap((page) =>
    LANGUAGES.map((lang) => ({
      url: `${siteUrl}/${lang}${page}`,
      alternates: { languages: Object.fromEntries(LANGUAGES.map((code) => [code, `${siteUrl}/${code}${page}`])) },
    })),
  )
}
