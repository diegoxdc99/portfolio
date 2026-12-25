'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import type { Language } from '@/types'

const SCROLL_KEY = 'language-scroll'

/** Scrolls once the new page is tall enough. Gives up after two seconds. */
function restoreScroll(top: number): () => void {
  const observer = new ResizeObserver(() => {
    if (document.documentElement.scrollHeight - window.innerHeight < top) return
    window.scrollTo({ top, behavior: 'instant' })
    observer.disconnect()
  })
  observer.observe(document.body)
  const timer = setTimeout(() => observer.disconnect(), 2000)
  return () => {
    clearTimeout(timer)
    observer.disconnect()
  }
}

/** Opens the same page in the other language, at the same height, and remembers the choice. */
export default function LanguageLink({ lang, label }: { lang: Language; label: string }) {
  const other: Language = lang === 'es' ? 'en' : 'es'
  const pathname = usePathname()
  const rest = pathname.split('/').slice(2).join('/')

  useEffect(() => {
    const saved = sessionStorage.getItem(SCROLL_KEY)
    if (!saved) return
    sessionStorage.removeItem(SCROLL_KEY)
    return restoreScroll(Number(saved))
  }, [])

  return (
    <Link
      href={rest ? `/${other}/${rest}` : `/${other}`}
      hrefLang={other}
      lang={other}
      scroll={false}
      onClick={() => {
        document.cookie = `lang=${other};path=/;max-age=31536000;samesite=lax`
        sessionStorage.setItem(SCROLL_KEY, String(window.scrollY))
      }}
      className="nav-link"
    >
      {label}
    </Link>
  )
}
