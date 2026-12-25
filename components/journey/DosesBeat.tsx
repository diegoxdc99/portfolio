import { pick } from '@/data/copy'
import type { JourneyCopy } from '@/data/journey'
import { portfolio } from '@/data/portfolio'
import type { Language } from '@/types'
import Beat from './Beat'

export default function DosesBeat({ lang, copy }: { lang: Language; copy: JourneyCopy }) {
  const { name, href, tech } = portfolio.openSource

  return (
    <Beat scene="medschedule" id="medschedule" labelledBy="medschedule-title">
      <h2 id="medschedule-title" className="beat-title">
        {name}
      </h2>
      <p className="beat-body">{copy.dosesBody}</p>
      <p className="role-tech">{tech.join(', ')}</p>
      <p className="beat-body">{copy.dosesHelp}</p>
      <div className="beat-actions">
        <a href={href} target="_blank" rel="noopener noreferrer" className="text-link">
          {pick('project', lang).code}
        </a>
      </div>
    </Beat>
  )
}
