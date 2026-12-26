import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import CvHeader from '@/components/cv/CvHeader'
import CvRole from '@/components/cv/CvRole'
import CvSkills from '@/components/cv/CvSkills'
import LanguageLink from '@/components/shared/LanguageLink'
import { copy, pick } from '@/data/copy'
import { portfolio } from '@/data/portfolio'
import { buildMetadata, cvFile } from '@/lib/site'
import { isLanguage } from '@/types'

export async function generateMetadata({ params }: PageProps<'/[lang]/cv'>): Promise<Metadata> {
  const { lang } = await params
  return isLanguage(lang) ? buildMetadata(lang, '/cv') : {}
}

/** One sheet for screen and paper. `pnpm cv` prints it to the PDF that visitors download. */
export default async function CvPage({ params }: PageProps<'/[lang]/cv'>) {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()
  const t = pick('cv', lang)
  const { project, openSource, experience, education, languages } = portfolio

  return (
    <>
      <nav className="cv-bar" aria-label={copy.nav.label[lang]}>
        <Link href={`/${lang}`} className="nav-link">
          {t.back}
        </Link>
        <LanguageLink lang={lang} label={copy.nav.switchTo[lang]} />
        <a href={cvFile(lang)} download className="button button-solid">
          {t.download}
        </a>
      </nav>

      <main id="main-content" className="cv">
        <CvHeader lang={lang} />

        <h2>{t.skills}</h2>
        <CvSkills lang={lang} />

        <h2>{t.experience}</h2>
        {[...experience].reverse().map((item) => (
          <CvRole key={item.id} item={item} lang={lang} />
        ))}

        <h2>{t.projects}</h2>
        {[project, openSource].map(({ name, href, description, tech }) => (
          <article key={name} className="cv-project">
            <h3>
              <a href={href}>{name}</a>
            </h3>
            <p>{description[lang]}</p>
            {tech.length > 0 && <p className="cv-tools">{tech.join(', ')}</p>}
          </article>
        ))}

        <h2>{t.education}</h2>
        {education.map(({ institution, degree, start, end, note }) => (
          <div key={institution}>
            <div className="cv-title">
              <h3>
                {degree[lang]}, {institution}
              </h3>
              <p className="cv-dates">
                {start} - {end}
              </p>
            </div>
            <p>{note[lang]}</p>
          </div>
        ))}

        <h2>{t.languages}</h2>
        <p>{languages.map(({ language, fluency }) => `${language[lang]} (${fluency[lang]})`).join(', ')}</p>
      </main>
    </>
  )
}
