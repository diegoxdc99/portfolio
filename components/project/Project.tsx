import { pick } from '@/data/copy'
import { portfolio } from '@/data/portfolio'
import { formatCompact } from '@/lib/dates'
import type { Language } from '@/types'
import ClipStrip from './ClipStrip'

export default function Project({ lang }: { lang: Language }) {
  const t = pick('project', lang)
  const { project } = portfolio
  const clips = project.clips.map(({ id, title, href, views }) => ({
    id,
    href,
    title: title[lang],
    views: `${formatCompact(views, lang)} ${views >= 1_000_000 && lang === 'es' ? 'de ' : ''}${t.views}`,
  }))

  return (
    <section id="project" aria-labelledby="project-title" className="quick-section">
      <div className="quick-head items-start!">
        <h2 id="project-title" className="quick-title">
          {project.name}
        </h2>
        <div>
          <p>{project.description[lang]}</p>
          <p className="mt-4 text-base text-muted">
            {t.built} {project.tech.join(', ')}. {project.status[lang]}.
          </p>
          <a href={project.href} target="_blank" rel="noopener noreferrer" className="text-link mt-5 inline-block text-base">
            {t.channel}
          </a>
        </div>
      </div>
      <ClipStrip clips={clips} watchLabel={t.watch} />
      <h3 className="project-how">{t.how}</h3>
      <ol className="project-steps">
        {project.steps.map(({ title, text }, index) => (
          <li key={title.en}>
            <p className="font-medium">
              {index + 1}. {title[lang]}
            </p>
            <p className="mt-1.5 text-soft">{text[lang]}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
