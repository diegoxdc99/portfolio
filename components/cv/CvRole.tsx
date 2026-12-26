import { copy, techList } from '@/data/copy'
import { formatNumericMonth } from '@/lib/dates'
import type { ExperienceItem, Language } from '@/types'

export default function CvRole({ item, lang }: { item: ExperienceItem; lang: Language }) {
  const end = item.end ? formatNumericMonth(item.end) : copy.cv.present[lang]

  return (
    <article className="cv-role" data-current={item.end === null}>
      <div className="cv-title">
        <h3>
          {item.position[lang]}, <span className="cv-company">{item.company}</span>
        </h3>
        <p className="cv-dates">
          {formatNumericMonth(item.start)} - {end}
        </p>
      </div>
      <p>{item.description[lang]}</p>
      <ul>
        {item.highlights.map(({ text }) => (
          <li key={text.en}>{text[lang]}</li>
        ))}
      </ul>
      {item.tech.length > 0 && <p className="cv-tools">{techList(item.tech, lang)}</p>}
    </article>
  )
}
