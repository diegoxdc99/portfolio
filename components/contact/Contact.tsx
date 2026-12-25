import Link from 'next/link'
import { copy, pick } from '@/data/copy'
import { portfolio } from '@/data/portfolio'
import type { Language } from '@/types'
import Band from './Band'

export default function Contact({ lang }: { lang: Language }) {
  const t = pick('contact', lang)
  const [linkedin, github] = portfolio.social

  return (
    <section id="contact" aria-labelledby="contact-title" className="quick-contact">
      <Band />
      <div className="quick-head">
        <h2 id="contact-title" className="contact-title">
          {t.title}
        </h2>
        <div>
          <p>{t.body}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-5">
            <a href={linkedin.href} target="_blank" rel="noopener noreferrer" className="button button-solid">
              {t.linkedin}
            </a>
            <a href={github.href} target="_blank" rel="noopener noreferrer" className="text-link">
              {github.network}
            </a>
            <Link href={`/${lang}/cv`} className="text-link">
              {copy.nav.cv[lang]}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
