'use client'

import { useWall } from './WallProvider'

interface JourneyRailProps {
  label: string
  stops: { id: string; name: string }[]
}

/** One mark per section: how long the page is, where you are, and a way to jump. */
export default function JourneyRail({ label, stops }: JourneyRailProps) {
  const { current } = useWall()

  return (
    <nav aria-label={label} className="journey-rail">
      <ol>
        {stops.map(({ id, name }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === current ? 'true' : undefined}>
              <span>{name}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
