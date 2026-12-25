import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Contact from '@/components/contact/Contact'
import Experience from '@/components/experience/Experience'
import Hero from '@/components/hero/Hero'
import Practice from '@/components/practice/Practice'
import OpenSource from '@/components/project/OpenSource'
import Project from '@/components/project/Project'
import Navbar from '@/components/shared/Navbar'
import Stack from '@/components/stack/Stack'
import { buildMetadata, buildPersonSchema } from '@/lib/site'
import { isLanguage } from '@/types'

export async function generateMetadata({ params }: PageProps<'/[lang]/quick'>): Promise<Metadata> {
  const { lang } = await params
  return isLanguage(lang) ? buildMetadata(lang, '/quick') : {}
}

export default async function QuickPage({ params }: PageProps<'/[lang]/quick'>) {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildPersonSchema(lang)) }}
      />
      <Navbar lang={lang} />
      <main id="main-content" tabIndex={-1} className="quick">
        <Hero lang={lang} />
        <Experience lang={lang} />
        <Project lang={lang} />
        <OpenSource lang={lang} />
        <Stack lang={lang} />
        <Practice lang={lang} />
        <Contact lang={lang} />
      </main>
    </>
  )
}
