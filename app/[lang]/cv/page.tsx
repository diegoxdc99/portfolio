import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import CvRole from '@/components/cv/CvRole'
import PrintButton from '@/components/cv/PrintButton'
import LanguageLink from '@/components/shared/LanguageLink'
import { copy, pick } from '@/data/copy'
import { portfolio } from '@/data/portfolio'
import { buildMetadata } from '@/lib/site'
import { isLanguage } from '@/types'

export async function generateMetadata({ params }: PageProps<'/[lang]/cv'>): Promise<Metadata> {
  const { lang } = await params
  return isLanguage(lang) ? buildMetadata(lang, '/cv') : {}
}

export default async function CvPage({ params }: PageProps<'/[lang]/cv'>) {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()
  const t = pick('cv', lang)
  const { basics, summary, project, experience, techStack, education, social } = portfolio

  return (
    <main id="main-content" className="cv">
      <div className="mb-14 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link href={`/${lang}`} className="nav-link">
          {t.back}
        </Link>
        <div className="flex items-center gap-6">
          <LanguageLink lang={lang} label={copy.nav.switchTo[lang]} />
          <PrintButton label={t.print} />
        </div>
      </div>

      <h1 className="font-display text-4xl leading-none font-medium tracking-tight sm:text-5xl print:text-3xl">{basics.name}</h1>
      <p className="mt-3 text-xl font-semibold print:text-base">
        {basics.headline[lang]}, {basics.location}
      </p>
      <p className="mt-2 flex flex-wrap gap-x-6">
        {social.map(({ id, href }) => (
          <a key={id} href={href} className="text-link">
            {href.replace(/^https:\/\/(www\.)?|\/$/g, '')}
          </a>
        ))}
      </p>
      <p className="mt-6 max-w-[70ch] print:mt-4">{summary[lang]}</p>

      <h2 className="cv-heading">{t.experience}</h2>
      {[...experience].reverse().map((item) => (
        <CvRole key={item.id} item={item} lang={lang} />
      ))}

      <h2 className="cv-heading">{t.project}</h2>
      <div className="cv-row">
        <p className="font-semibold">{project.name}</p>
        <div>
          <p>{project.description[lang]}</p>
          <p className="mt-2 text-sm">{project.tech.join(', ')}</p>
        </div>
      </div>

      <h2 className="cv-heading">{t.skills}</h2>
      <dl className="space-y-1">
        {techStack.map(({ id, name, keywords }) => (
          <div key={id} className="cv-row">
            <dt className="font-semibold">{name[lang]}</dt>
            <dd>{keywords.join(', ')}</dd>
          </div>
        ))}
      </dl>

      <h2 className="cv-heading">{t.education}</h2>
      {education.map(({ institution, degree, start, end, note }) => (
        <div key={institution} className="cv-row">
          <p>
            {start} – {end}
          </p>
          <p>
            <strong className="font-semibold">{degree[lang]}</strong>, {institution}. {note[lang]}
          </p>
        </div>
      ))}
    </main>
  )
}
