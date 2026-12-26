'use client'

import { useStepKeys } from '@/hooks/useStepKeys'
import type { MenuStop } from './SectionMenu'
import { useWall } from './WallProvider'

/** One mark per section: how long the page is, where you are, and a way to jump. */
export default function JourneyRail({ label, stops }: { label: string; stops: MenuStop[] }) {
  const { current } = useWall()
  useStepKeys(stops, current)

  return (
    <nav aria-label={label} className="journey-rail">
      <ol>
        {stops.map(({ id, name, note }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === current ? 'true' : undefined}>
              <span>{note ? `${name}, ${note}` : name}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
