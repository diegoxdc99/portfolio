import type { Viewport } from 'next'
import { Hubot_Sans, Mona_Sans } from 'next/font/google'
import { notFound } from 'next/navigation'
import { copy } from '@/data/copy'
import { isLanguage, LANGUAGES } from '@/types'
import '../globals.css'

const display = Hubot_Sans({ subsets: ['latin'], axes: ['wdth'], variable: '--font-hubot', display: 'swap' })
const text = Mona_Sans({ subsets: ['latin'], variable: '--font-mona', display: 'swap' })

export const viewport: Viewport = { themeColor: '#161719', colorScheme: 'dark' }

export const dynamicParams = false

export function generateStaticParams() {
  return LANGUAGES.map((lang) => ({ lang }))
}

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()

  return (
    <html lang={lang} className={`${display.variable} ${text.variable}`}>
      <body>
        <a href="#main-content" className="skip-link">
          {copy.nav.skip[lang]}
        </a>
        {children}
      </body>
    </html>
  )
}
