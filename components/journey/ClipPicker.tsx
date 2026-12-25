'use client'

import { useState } from 'react'
import { useWall } from './WallProvider'

interface Clip {
  id: string
  title: string
  views: string
  href: string
}

interface ClipPickerProps {
  clips: Clip[]
  initial: string
  help: string
  watch: string
}

export default function ClipPicker({ clips, initial, help, watch }: ClipPickerProps) {
  const { wall } = useWall()
  const [selected, setSelected] = useState(initial)
  const current = clips.find(({ id }) => id === selected) ?? clips[0]

  function handleSelect(id: string) {
    if (id === selected) return
    setSelected(id)
    wall.current?.playClip(id)
  }

  return (
    <div data-solid>
      <p className="clip-help">{help}</p>
      <ul className="clip-list">
        {clips.map(({ id, title, views }) => (
          <li key={id}>
            <button type="button" aria-pressed={id === selected} onClick={() => handleSelect(id)}>
              <span>{title}</span>
              <span className="clip-views">{views}</span>
            </button>
          </li>
        ))}
      </ul>
      <a href={current.href} target="_blank" rel="noopener noreferrer" className="text-link mt-4 inline-block">
        {watch}
      </a>
    </div>
  )
}
