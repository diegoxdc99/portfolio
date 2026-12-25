import type { ExperienceItem, Language } from '@/types'
import { copy } from '@/data/copy'
import { formatMonth } from '@/lib/dates'
import Beat from './Beat'

export default function RoleBeat({ role, lang }: { role: ExperienceItem; lang: Language }) {
  const titleId = `role-${role.id}`
  const end = role.end ? formatMonth(role.end, lang) : copy.experience.present[lang]

  return (
    <Beat id={`job-${role.id}`} scene={role.id} labelledBy={`${titleId} ${titleId}-position`} stay={0.7}>
      <h3 id={titleId} className="beat-title">
        {role.company}
      </h3>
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
      {role.tech.length > 0 && <p className="role-tech">{role.tech.slice(0, 7).join(', ')}</p>}
    </Beat>
  )
}
