import type { ReactNode } from 'react'

interface BeatProps {
  /** Scene the wall draws while this section is on screen. */
  scene: string
  id?: string
  labelledBy: string
  /** How long the section stays, in screens. */
  screens?: number
  children: ReactNode
}

/** A section whose text stays still while the wall changes behind it. */
export default function Beat({ scene, id, labelledBy, screens = 1.7, children }: BeatProps) {
  return (
    <section
      id={id}
      data-scene={scene}
      aria-labelledby={labelledBy}
      className="beat"
      style={{ minHeight: `${screens * 100}svh` }}
    >
      <div className="beat-text">{children}</div>
    </section>
  )
}
