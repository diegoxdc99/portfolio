'use client'

import type { CSSProperties, ReactNode } from 'react'
import { useWall } from './WallProvider'

interface BeatProps {
  id: string
  /** Scene the wall draws while this section is on screen. */
  scene: string
  /** Place among the sections that share a scene. */
  step?: number
  labelledBy: string
  /** How much scroll the section takes, in screens. */
  stay?: number
  children: ReactNode
}

/** A section whose text stays still, and changes at the same time as the wall behind it. */
export default function Beat({ id, scene, step, labelledBy, stay = 0.85, children }: BeatProps) {
  const { current } = useWall()

  return (
    <section
      id={id}
      data-scene={scene}
      data-step={step}
      data-current={current === id}
      aria-labelledby={labelledBy}
      className="beat"
      style={{ '--stay': stay } as CSSProperties}
    >
      <div className="beat-text">{children}</div>
    </section>
  )
}
