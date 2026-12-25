import Link from 'next/link'
import { pick } from '@/data/copy'
import { journeyCopy } from '@/data/journey'
import { portfolio } from '@/data/portfolio'
import type { Language } from '@/types'
import LanguageLink from './LanguageLink'

export default function Navbar({ lang }: { lang: Language }) {
  const t = pick('nav', lang)
  const links = [
    { href: '#experience', label: t.experience },
    { href: '#project', label: t.project },
    { href: '#stack', label: t.stack },
    { href: '#contact', label: t.contact },
  ]

  return (
    <header className="site-nav">
      <a href="#home" className="font-medium">
        {portfolio.basics.shortName}
      </a>
      <nav aria-label={t.label} className="flex items-center gap-5 lg:gap-8">
        {links.map(({ href, label }) => (
          <a key={href} href={href} className="nav-link max-lg:hidden">
            {label}
          </a>
        ))}
        <Link href={`/${lang}`} className="nav-link">
          {journeyCopy(lang).full}
        </Link>
        <Link href={`/${lang}/cv`} className="nav-link max-md:hidden">
          {t.cv}
        </Link>
        <LanguageLink lang={lang} label={t.switchTo} />
      </nav>
    </header>
  )
}
