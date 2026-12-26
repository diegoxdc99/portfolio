import Link from 'next/link'
import { pick } from '@/data/copy'
import type { JourneyCopy } from '@/data/journey'
import { portfolio } from '@/data/portfolio'
import type { Language } from '@/types'
import LanguageLink from '../shared/LanguageLink'
import SectionMenu, { type MenuStop } from './SectionMenu'

interface JourneyNavProps {
  lang: Language
  copy: JourneyCopy
  stops: MenuStop[]
}

/** The CV is always one click away. On phones the rest of the links live in the menu. */
export default function JourneyNav({ lang, copy, stops }: JourneyNavProps) {
  const t = pick('nav', lang)
  const links = [
    { href: `#${stops[1].id}`, label: t.experience },
    { href: '#project', label: t.project },
    { href: '#stack', label: t.stack },
    { href: '#contact', label: t.contact },
  ]

  return (
    <header className="journey-nav">
      <a href="#home" className="font-medium whitespace-nowrap">
        {portfolio.basics.shortName}
      </a>
      <nav aria-label={t.label} className="flex items-center gap-5 lg:gap-7">
        {links.map(({ href, label }) => (
          <a key={href} href={href} className="journey-link max-xl:hidden">
            {label}
          </a>
        ))}
        <Link href={`/${lang}/quick`} className="journey-link max-md:hidden">
          {copy.quick}
        </Link>
        <Link href={`/${lang}/cv`} className="journey-link">
          {t.cv}
        </Link>
        <span className="contents max-md:hidden">
          <LanguageLink lang={lang} label={t.switchTo} />
        </span>
        <SectionMenu label={copy.menu} close={copy.close} stops={stops}>
          <Link href={`/${lang}/quick`} className="text-link">
            {copy.quick}
          </Link>
          {portfolio.social.map(({ id, network, href }) => (
            <a key={id} href={href} target="_blank" rel="noopener noreferrer" className="text-link">
              {network}
            </a>
          ))}
          <LanguageLink lang={lang} label={t.switchTo} />
        </SectionMenu>
      </nav>
    </header>
  )
}
