'use client'

import { useState } from 'react'
import LoopVideo from '../shared/LoopVideo'

interface ClipStripProps {
  clips: { id: string; title: string; views: string; href: string }[]
  watchLabel: string
}

/** Reels that scroll at different speeds. The chosen one plays in color, the rest wait in gray. */
export default function ClipStrip({ clips, watchLabel }: ClipStripProps) {
  const [active, setActive] = useState(clips[0].id)

  return (
    <ul className="reels">
      {clips.map(({ id, title, views, href }) => (
        <li key={id} data-active={id === active} className="reel" onPointerEnter={() => setActive(id)}>
          <a href={href} target="_blank" rel="noopener noreferrer" onFocus={() => setActive(id)}>
            <span className="reel-frame">
              <LoopVideo id={id} isPlaying={id === active} />
            </span>
            <span className="reel-title">{title}</span>
            <span className="reel-views">{views}</span>
            <span className="sr-only">{watchLabel}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
