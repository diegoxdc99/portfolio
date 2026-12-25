import { pick } from '@/data/copy'
import { journeyCopy } from '@/data/journey'
import { portfolio } from '@/data/portfolio'
import { buildBars, career } from '@/lib/stack'
import type { SceneSpec } from '@/lib/wall/types'
import type { Language } from '@/types'
import Beat from './Beat'
import ChargeDemo from './ChargeDemo'
import ContactBeat from './ContactBeat'
import DosesBeat from './DosesBeat'
import HeroBeat from './HeroBeat'
import JourneyNav from './JourneyNav'
import JourneyRail from './JourneyRail'
import ProjectBeat from './ProjectBeat'
import RoleBeat from './RoleBeat'
import WallProvider from './WallProvider'

const FIRST_CLIP = 'tape'
const BAR_COUNT = 9

/** The main page: one wall of pins that becomes each part of the story. */
export default function Journey({ lang }: { lang: Language }) {
  const copy = journeyCopy(lang)
  const roles = [...career].reverse()
  const bars = buildBars(lang, BAR_COUNT)
  const specs: SceneSpec[] = [
    { id: 'hero', kind: 'portrait', src: portfolio.basics.avatarLargeUrl, depthSrc: portfolio.basics.avatarDepthUrl },
    { id: 'charge', kind: 'charge' },
    ...roles.flatMap(({ id, emblem }, index): SceneSpec[] =>
      emblem ? [{ id, kind: 'emblem', emblem, index }] : [],
    ),
    { id: 'project', kind: 'clip', clip: FIRST_CLIP },
    { id: 'medschedule', kind: 'doses' },
    { id: 'stack', kind: 'bars', bars, ends: [career[0].start.slice(0, 4), pick('experience', lang).present] },
    { id: 'contact', kind: 'ok' },
  ]

  const nav = pick('nav', lang)
  const stops = [
    { id: 'home', name: portfolio.basics.shortName },
    { id: 'charge', name: copy.chargeStop },
    { id: 'experience', name: nav.experience },
    ...roles.map(({ id, company, start }) => ({ id: `job-${id}`, name: `${company}, ${start.slice(0, 4)}` })),
    { id: 'project', name: portfolio.project.name },
    { id: 'medschedule', name: portfolio.openSource.name },
    { id: 'stack', name: nav.stack },
    { id: 'contact', name: nav.contact },
  ]

  return (
    <WallProvider specs={specs} first={stops[0].id}>
      <JourneyNav lang={lang} copy={copy} />
      <JourneyRail label={copy.rail} stops={stops} />
      <main id="main-content" tabIndex={-1} className="outline-none">
        <HeroBeat lang={lang} copy={copy} />
        <Beat scene="charge" id="charge" labelledBy="charge-title">
          <h2 id="charge-title" className="beat-title">
            {copy.chargeTitle}
          </h2>
          <p className="beat-body">{copy.chargeBody}</p>
          <ChargeDemo lang={lang} pay={copy.pay} reset={copy.reset} />
        </Beat>
        <Beat scene={roles[0].id} id="experience" labelledBy="jobs-title" stay={0.6}>
          <h2 id="jobs-title" className="beat-title">
            {copy.jobsTitle}
          </h2>
          <p className="beat-body">{copy.jobsBody}</p>
        </Beat>
        {roles.map((role) => (
          <RoleBeat key={role.id} role={role} lang={lang} />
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
