import Link from 'next/link'
import { pick } from '@/data/copy'
import { portfolio } from '@/data/portfolio'
import type { Language } from '@/types'
import Engraving from './Engraving'

/** First screen: who Diego is, what he does and how to reach him, without scrolling. */
export default function Hero({ lang }: { lang: Language }) {
  const t = pick('hero', lang)
  const { basics, facts, social } = portfolio
  const [linkedin, github] = social

  return (
    <section id="home" aria-labelledby="hero-title" className="quick-hero">
      <Engraving
        photoSrc={basics.avatarUrl}
        largeSrc={basics.avatarLargeUrl}
        depthSrc={basics.avatarDepthUrl}
        alt={t.photo}
      />
      <div className="quick-intro">
        <h1 id="hero-title">
          <span className="quick-name">{basics.shortName}</span>
          <span className="quick-role">
            {basics.headline[lang]}, {basics.location}
          </span>
        </h1>
        <p className="quick-pitch">{basics.pitch[lang]}</p>
        <div className="quick-actions">
          <a href={linkedin.href} target="_blank" rel="noopener noreferrer" className="button button-solid">
            {linkedin.network}
          </a>
          <Link href={`/${lang}/cv`} className="text-link">
            {t.cv}
          </Link>
          <a href={github.href} target="_blank" rel="noopener noreferrer" className="text-link">
            {github.network}
          </a>
        </div>
      </div>
      <dl className="quick-facts" aria-label={t.factsLabel}>
        {facts.map(({ label, value }) => (
          <div key={label.en}>
            <dt>{label[lang]}</dt>
            <dd>{value[lang]}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
