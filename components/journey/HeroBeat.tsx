import Link from 'next/link'
import { pick } from '@/data/copy'
import type { JourneyCopy } from '@/data/journey'
import { portfolio } from '@/data/portfolio'
import type { Language } from '@/types'
import Beat from './Beat'

/** First screen: who Diego is, what he does and how to reach him. */
export default function HeroBeat({ lang, copy }: { lang: Language; copy: JourneyCopy }) {
  const { basics, social } = portfolio
  const [linkedin] = social

  return (
    <Beat scene="hero" id="home" labelledBy="hero-title" stay={0.6}>
      <h1 id="hero-title">
        <span className="hero-name">{basics.shortName}</span>
        <span className="hero-job">{basics.headline[lang]}</span>
      </h1>
      <p className="beat-body">{basics.pitch[lang]}</p>
      <div className="beat-actions">
        <a href={linkedin.href} target="_blank" rel="noopener noreferrer" className="button journey-button">
          {linkedin.network}
        </a>
        <Link href={`/${lang}/cv`} className="text-link">
          {pick('hero', lang).cv}
        </Link>
      </div>
      <p className="hero-hint">
        <span className="hint-mouse">{copy.hint}</span>
        <span className="hint-touch">{copy.hintTouch}</span>
        <span className="hint-tilt">{copy.hintTilt}</span>
      </p>
      <p className="hero-missing">
        {copy.missing}{' '}
        <Link href={`/${lang}/quick`} className="text-link">
          {copy.quick}
        </Link>
      </p>
    </Beat>
  )
}
