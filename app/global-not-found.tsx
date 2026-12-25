import type { Metadata } from 'next'
import { Hubot_Sans, Mona_Sans } from 'next/font/google'
import Link from 'next/link'
import { copy } from '@/data/copy'
import { LANGUAGES } from '@/types'
import './globals.css'

const display = Hubot_Sans({ subsets: ['latin'], axes: ['wdth'], variable: '--font-hubot', display: 'swap' })
const text = Mona_Sans({ subsets: ['latin'], variable: '--font-mona', display: 'swap' })

export const metadata: Metadata = { title: 'Diego Meneses, 404' }

/** Unknown addresses have no language, so the page speaks both. */
export default function GlobalNotFound() {
  return (
    <html lang="es" className={`${display.variable} ${text.variable}`}>
      <body>
        <main className="not-found">
          <h1 className="contact-title">404</h1>
          {LANGUAGES.map((lang) => (
            <p key={lang} lang={lang}>
              {copy.notFound.text[lang]}{' '}
              <Link href={`/${lang}`} className="text-link">
                {copy.notFound.home[lang]}
              </Link>
            </p>
          ))}
        </main>
      </body>
    </html>
  )
}
