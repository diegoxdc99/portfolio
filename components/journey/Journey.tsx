import { preload } from 'react-dom'
import { pick } from '@/data/copy'
import { journeyCopy } from '@/data/journey'
import { portfolio } from '@/data/portfolio'
import { buildBars, career } from '@/lib/stack'
import type { SceneSpec } from '@/lib/wall/types'
import type { Language } from '@/types'
import Beat from './Beat'
import ContactBeat from './ContactBeat'
import DosesBeat from './DosesBeat'
import HeroBeat from './HeroBeat'
import JourneyNav from './JourneyNav'
import JourneyRail from './JourneyRail'
import ProjectBeat from './ProjectBeat'
import RoleBeat from './RoleBeat'
import WallFallback from './WallFallback'
import WallProvider from './WallProvider'

const FIRST_CLIP = 'tape'
const BAR_COUNT = 9

/** The main page: one wall of pins that becomes each part of the story. */
export default function Journey({ lang }: { lang: Language }) {
  const copy = journeyCopy(lang)
  const { avatarLargeUrl, avatarDepthUrl } = portfolio.basics
  // The wall asks for them once it is running. This way they are already here.
  for (const src of [avatarLargeUrl, avatarDepthUrl]) preload(src, { as: 'image' })
  const roles = [...career].reverse()
  const bars = buildBars(lang, BAR_COUNT)
  const specs: SceneSpec[] = [
    { id: 'hero', kind: 'portrait', src: avatarLargeUrl, depthSrc: avatarDepthUrl },
    {
      id: 'career',
      kind: 'career',
      jobs: roles.flatMap(({ emblem, start }) => (emblem ? [{ emblem, year: start.slice(0, 4) }] : [])),
    },
    { id: 'project', kind: 'clip', clip: FIRST_CLIP },
    { id: 'medschedule', kind: 'doses' },
    { id: 'stack', kind: 'bars', bars, ends: [career[0].start.slice(0, 4), pick('experience', lang).present] },
    { id: 'contact', kind: 'ok' },
  ]

  const nav = pick('nav', lang)
  const stops = [
    { id: 'home', name: portfolio.basics.shortName },
    ...roles.map(({ id, company, start }) => ({ id: `job-${id}`, name: company, note: start.slice(0, 4) })),
    { id: 'project', name: portfolio.project.name },
    { id: 'medschedule', name: portfolio.openSource.name },
    { id: 'stack', name: nav.stack },
    { id: 'contact', name: nav.contact },
  ]

  return (
    <WallProvider specs={specs} first={stops[0].id} fallback={<WallFallback />}>
      <JourneyNav lang={lang} copy={copy} stops={stops} />
      <JourneyRail label={copy.rail} stops={stops} />
      <main id="main-content" tabIndex={-1} className="outline-none">
        <HeroBeat lang={lang} copy={copy} />
        {roles.map((role, index) => (
          <RoleBeat key={role.id} role={role} lang={lang} step={index} />
        ))}
        <ProjectBeat lang={lang} copy={copy} initialClip={FIRST_CLIP} />
        <DosesBeat lang={lang} copy={copy} />
        <Beat scene="stack" id="stack" labelledBy="stack-title">
          <h2 id="stack-title" className="beat-title">
            {copy.stackTitle}
          </h2>
          <p className="beat-body">{copy.stackBody}</p>
          <ul className="sr-only">
            {bars.map(({ name, time }) => (
              <li key={name}>
                {name}, {time}
              </li>
            ))}
          </ul>
        </Beat>
        <ContactBeat lang={lang} copy={copy} />
      </main>
    </WallProvider>
  )
}
