import { copy } from '@/data/copy'
import { portfolio } from '@/data/portfolio'
import type { Language } from '@/types'

export default function Practice({ lang }: { lang: Language }) {
  return (
    <section aria-labelledby="practice-title" className="quick-section">
      <h2 id="practice-title" className="quick-title">
        {copy.practice.title[lang]}
      </h2>
      <ul className="practice-list">
        {portfolio.practices.map(({ id, title, text }) => (
          <li key={id}>
            <h3>{title[lang]}</h3>
            <p>{text[lang]}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
