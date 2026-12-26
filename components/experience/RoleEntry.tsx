import { copy, techList } from '@/data/copy'
import { formatMonth, monthsCovered } from '@/lib/dates'
import type { ExperienceItem, Language } from '@/types'
import Rosette from './Rosette'

export default function RoleEntry({ role, lang, index }: { role: ExperienceItem; lang: Language; index: number }) {
  const t = copy.experience
  const end = role.end ? formatMonth(role.end, lang) : t.present[lang]

  return (
    <li className="role-entry" data-current={role.end === null}>
      <div>
        <h3 className="role-name">{role.company}</h3>
        <p className="role-position">{role.position[lang]}</p>
        <p className="role-dates">
          {formatMonth(role.start, lang)} – {end}
        </p>
      </div>
      <div className="role-work">
        <p className="role-summary">{role.description[lang]}</p>
        <ul>
          {role.highlights.map(({ text }) => (
            <li key={text.en}>{text[lang]}</li>
          ))}
        </ul>
        {role.tech.length > 0 && <p className="role-tools">{techList(role.tech, lang)}</p>}
      </div>
      <Rosette id={role.id} months={monthsCovered([role])} label={t.months[lang]} variant={index} />
    </li>
  )
}
