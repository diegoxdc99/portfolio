import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Journey from '@/components/journey/Journey'
import { buildMetadata, buildPersonSchema } from '@/lib/site'
import { isLanguage } from '@/types'

export async function generateMetadata({ params }: PageProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params
  return isLanguage(lang) ? buildMetadata(lang, '') : {}
}

export default async function HomePage({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildPersonSchema(lang)) }}
      />
      <Journey lang={lang} />
    </>
  )
}
