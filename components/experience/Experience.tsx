import { pick } from '@/data/copy'
import { career } from '@/lib/stack'
import type { Language } from '@/types'
import RoleEntry from './RoleEntry'

export default function Experience({ lang }: { lang: Language }) {
  const t = pick('experience', lang)

  return (
    <section id="experience" aria-labelledby="experience-title" className="quick-section">
      <div className="quick-head">
        <h2 id="experience-title" className="quick-title">
          {t.title}
        </h2>
        <p>{t.intro}</p>
      </div>
      <ol className="role-list">
        {[...career].reverse().map((role, index) => (
          <RoleEntry key={role.id} role={role} lang={lang} index={index} />
        ))}
      </ol>
    </section>
  )
}
