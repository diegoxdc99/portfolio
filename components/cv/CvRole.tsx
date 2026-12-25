import { copy } from '@/data/copy'
import { formatMonth } from '@/lib/dates'
import type { ExperienceItem, Language } from '@/types'

export default function CvRole({ item, lang }: { item: ExperienceItem; lang: Language }) {
  const end = item.end ? formatMonth(item.end, lang) : copy.experience.present[lang]

  return (
    <article className="cv-role">
      <p className="text-sm sm:pt-1 print:pt-0.5">
        {formatMonth(item.start, lang)} – {end}
      </p>
      <div>
        <h3 className="text-lg leading-snug font-semibold print:text-base">
          {item.position[lang]}, {item.company}
        </h3>
        <p>{item.description[lang]}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {item.highlights.map(({ text }) => (
            <li key={text.en}>{text[lang]}</li>
          ))}
        </ul>
        {item.tech.length > 0 && <p className="mt-2 text-sm">{item.tech.join(', ')}</p>}
      </div>
    </article>
  )
}
