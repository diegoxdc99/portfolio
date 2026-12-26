import type { ExperienceItem, Language } from '@/types'
import { copy, techList } from '@/data/copy'
import { formatMonth } from '@/lib/dates'
import Beat from './Beat'

export default function RoleBeat({ role, lang, step }: { role: ExperienceItem; lang: Language; step: number }) {
  const titleId = `role-${role.id}`
  const end = role.end ? formatMonth(role.end, lang) : copy.experience.present[lang]

  return (
    <Beat id={`job-${role.id}`} scene="career" step={step} labelledBy={`${titleId} ${titleId}-position`} stay={0.7}>
      <h2 id={titleId} className="beat-title">
        {role.company}
      </h2>
      <p id={`${titleId}-position`} className="role-line">
        {role.position[lang]}
        <span>
          {formatMonth(role.start, lang)} – {end}
        </span>
      </p>
      <ul className="role-points">
        {role.highlights.slice(0, 3).map(({ text }) => (
          <li key={text.en}>{text[lang]}</li>
        ))}
      </ul>
      {role.tech.length > 0 && <p className="role-tech">{techList(role.tech.slice(0, 7), lang)}</p>}
    </Beat>
  )
}
