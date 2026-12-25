import Image from 'next/image'
import { copy } from '@/data/copy'
import { portfolio } from '@/data/portfolio'
import type { Language } from '@/types'

const readable = (href: string) => href.replace(/^https:\/\/(www\.)?|\/$/g, '')

/** Who Diego is and how to reach him, for someone with ten seconds. */
export default function CvHeader({ lang }: { lang: Language }) {
  const { basics, facts, social, summary } = portfolio
  const focus = facts.find(({ id }) => id === 'focus')
  const links = [...social.map(({ href }) => href), basics.website]

  return (
    <header className="cv-header">
      <Image src={basics.avatarUrl} alt={copy.hero.photo[lang]} width={400} height={400} unoptimized priority />
      <div className="cv-intro">
        <h1>{basics.name}</h1>
        <p className="cv-job">
          {basics.headline[lang]}, {basics.location}
        </p>
        {focus && <p className="cv-focus">{focus.value[lang]}</p>}
        <p className="cv-links">
          {links.map((href) => (
            <a key={href} href={href}>
              {readable(href)}
            </a>
          ))}
        </p>
        <p className="cv-summary">{summary[lang]}</p>
      </div>
    </header>
  )
}
