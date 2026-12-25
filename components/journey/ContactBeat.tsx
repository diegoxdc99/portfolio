import Link from 'next/link'
import { pick } from '@/data/copy'
import type { JourneyCopy } from '@/data/journey'
import { portfolio } from '@/data/portfolio'
import type { Language } from '@/types'
import Beat from './Beat'

export default function ContactBeat({ lang, copy }: { lang: Language; copy: JourneyCopy }) {
  const t = pick('contact', lang)
  const [linkedin, github] = portfolio.social

  return (
    <Beat scene="contact" id="contact" labelledBy="contact-title" screens={1.4}>
      <h2 id="contact-title" className="beat-title">
        {copy.okTitle}
      </h2>
      <p className="beat-body">{t.body}</p>
      <div className="beat-actions">
        <a href={linkedin.href} target="_blank" rel="noopener noreferrer" className="button journey-button">
          {t.linkedin}
        </a>
        <a href={github.href} target="_blank" rel="noopener noreferrer" className="text-link">
          {github.network}
        </a>
        <Link href={`/${lang}/cv`} className="text-link">
          {pick('nav', lang).cv}
        </Link>
      </div>
    </Beat>
  )
}
