import { Fragment } from 'react'
import { buildSkills } from '@/lib/stack'
import type { Language } from '@/types'

/** Skills as plain text, with their years, so hiring systems can read them. */
export default function CvSkills({ lang }: { lang: Language }) {
  return (
    <dl className="cv-skills">
      {buildSkills(lang).map(({ id, name, skills }) => (
        <div key={id}>
          <dt>{name}:</dt>{' '}
          <dd>
            {skills.map((skill, i) => (
              <Fragment key={skill.name}>
                {i > 0 && ', '}
                <span>
                  <strong>{skill.name}</strong>
                  {skill.time && ` (${skill.time})`}
                </span>
              </Fragment>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}
