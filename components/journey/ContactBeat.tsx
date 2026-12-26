import Link from 'next/link'
import { pick } from '@/data/copy'
import type { JourneyCopy } from '@/data/journey'
import { portfolio } from '@/data/portfolio'
import type { Language } from '@/types'
import Beat from './Beat'
import ResponseTime from './ResponseTime'
import TerminalLine from './TerminalLine'

export default function ContactBeat({ lang, copy }: { lang: Language; copy: JourneyCopy }) {
  const t = pick('contact', lang)
  const { basics, social } = portfolio
  const [linkedin, github] = social

  return (
    <Beat scene="contact" id="contact" labelledBy="contact-title">
      <h2 id="contact-title" className="beat-title">
        {copy.okTitle}
      </h2>
      <p className="beat-body">
        <ResponseTime lang={lang} /> {t.body}
      </p>
      <div className="beat-actions">
        <a href={linkedin.href} target="_blank" rel="noopener noreferrer" className="button journey-button">
          {t.linkedin}
        </a>
        <Link href={`/${lang}/cv`} className="text-link">
          {pick('nav', lang).cv}
        </Link>
        <a href={github.href} target="_blank" rel="noopener noreferrer" className="text-link">
          {github.network}
        </a>
        <a href={basics.source} target="_blank" rel="noopener noreferrer" className="text-link">
          {copy.source}
        </a>
      </div>
      <TerminalLine text={copy.terminal} command={`curl -L ${new URL(basics.website).host}`} copied={copy.copied} />
    </Beat>
  )
}
