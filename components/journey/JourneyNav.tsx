import Link from 'next/link'
import { pick } from '@/data/copy'
import type { JourneyCopy } from '@/data/journey'
import { portfolio } from '@/data/portfolio'
import type { Language } from '@/types'
import LanguageLink from '../shared/LanguageLink'

export default function JourneyNav({ lang, copy }: { lang: Language; copy: JourneyCopy }) {
  const t = pick('nav', lang)
  const links = [
    { href: '#experience', label: t.experience },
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
        <Link href={`/${lang}/quick`} className="journey-link">
          {copy.quick}
        </Link>
        <LanguageLink lang={lang} label={t.switchTo} />
      </nav>
    </header>
  )
}
