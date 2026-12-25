import Image from 'next/image'
import { pick } from '@/data/copy'
import { portfolio } from '@/data/portfolio'
import type { Language } from '@/types'

export default function OpenSource({ lang }: { lang: Language }) {
  const t = pick('project', lang)
  const { name, href, description, tech, shotAlt } = portfolio.openSource

  return (
    <section id="medschedule" aria-labelledby="medschedule-title" className="quick-section">
      <div className="quick-head items-start!">
        <h2 id="medschedule-title" className="quick-title">
          {name}
        </h2>
        <div>
          <p>{description[lang]}</p>
          <p className="mt-4 text-base text-muted">
            {t.built} {tech.join(', ')}.
          </p>
          <a href={href} target="_blank" rel="noopener noreferrer" className="text-link mt-5 inline-block text-base">
            {t.code}
          </a>
        </div>
      </div>
      <div role="img" aria-label={shotAlt[lang]} className="app-shots">
        <Image
          src={`/medschedule/desktop-${lang}.webp`}
          alt=""
          width={1920}
          height={1275}
          sizes="80vw"
          className="app-desktop"
        />
        <Image
          src={`/medschedule/phone-${lang}.webp`}
          alt=""
          width={780}
          height={1688}
          sizes="(width >= 48rem) 24vw, 20rem"
          className="app-phone"
        />
      </div>
    </section>
  )
}
