'use client'

import { useRef, type MouseEvent, type ReactNode } from 'react'
import { useWall } from './WallProvider'

export interface MenuStop {
  id: string
  name: string
  /** Short detail next to the name, like the year of a job. */
  note?: string
}

interface SectionMenuProps {
  label: string
  close: string
  stops: MenuStop[]
  /** Links that leave the page. */
  children: ReactNode
}

/** Every section in one tap, for screens without room for the links. */
export default function SectionMenu({ label, close, stops, children }: SectionMenuProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { current } = useWall()

  function handleClick({ target }: MouseEvent<HTMLDialogElement>) {
    if (target instanceof Element && target.closest('a')) dialog.current?.close()
  }

  return (
    <>
      <button type="button" className="journey-link xl:hidden" onClick={() => dialog.current?.showModal()}>
        {label}
      </button>
      <dialog ref={dialog} aria-label={label} className="section-menu" onClick={handleClick}>
        <form method="dialog">
          <button className="journey-link">{close}</button>
        </form>
        <ol>
          {stops.map(({ id, name, note }) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={id === current ? 'true' : undefined}>
                {name}
                {note && <span>{note}</span>}
              </a>
            </li>
          ))}
        </ol>
        <div className="menu-links">{children}</div>
      </dialog>
    </>
  )
}
