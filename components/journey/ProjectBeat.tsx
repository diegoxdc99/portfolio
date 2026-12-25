import { pick } from '@/data/copy'
import type { JourneyCopy } from '@/data/journey'
import { portfolio } from '@/data/portfolio'
import { formatCompact } from '@/lib/dates'
import type { Language } from '@/types'
import Beat from './Beat'
import ClipPicker from './ClipPicker'

interface ProjectBeatProps {
  lang: Language
  copy: JourneyCopy
  initialClip: string
}

export default function ProjectBeat({ lang, copy, initialClip }: ProjectBeatProps) {
  const t = pick('project', lang)
  const { project } = portfolio
  const clips = project.clips.map(({ id, title, href, views }) => ({
    id,
    href,
    title: title[lang],
    views: `${formatCompact(views, lang)} ${views >= 1_000_000 && lang === 'es' ? 'de ' : ''}${t.views}`,
  }))

  return (
    <Beat scene="project" id="project" labelledBy="project-title" screens={2}>
      <h2 id="project-title" className="beat-title">
        {project.name}
      </h2>
      <p className="beat-body">{copy.projectBody}</p>
      <ClipPicker clips={clips} initial={initialClip} help={copy.clipHelp} watch={t.watch} />
    </Beat>
  )
}
