'use client'

import { createContext, use, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { useCurrentStop } from '@/hooks/useCurrentStop'
import { prefersReducedMotion } from '@/lib/motion'
import { mountWall } from '@/lib/wall/mount'
import type { SceneSpec } from '@/lib/wall/types'
import type { Wall } from '@/lib/wall/wall'

interface WallAccess {
  wall: RefObject<Wall | null>
  /** Id of the section on screen. */
  current: string
}

const WallContext = createContext<WallAccess | null>(null)

export function useWall(): WallAccess {
  const access = use(WallContext)
  if (!access) throw new Error('useWall needs a WallProvider')
  return access
}

interface WallProviderProps {
  specs: SceneSpec[]
  /** Id of the first section. */
  first: string
  children: ReactNode
}

/** The wall stays fixed behind the page. The sections inside decide what it draws. */
export default function WallProvider({ specs, first, children }: WallProviderProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const tags = useRef<HTMLDivElement>(null)
  const wall = useRef<Wall | null>(null)
  const current = useCurrentStop(first)
  const [isReady, setIsReady] = useState(false)
  const [isLight, setIsLight] = useState(false)

  useEffect(() => {
    if (!canvas.current || !tags.current) return
    const unmount = mountWall({
      canvas: canvas.current,
      tags: tags.current,
      specs,
      isCalm: prefersReducedMotion(),
      onHover: (isPressable) => {
        document.documentElement.style.cursor = isPressable ? 'pointer' : ''
      },
      onTone: setIsLight,
      onReady: (instance) => {
        wall.current = instance
        setIsReady(true)
      },
    })
    return () => {
      unmount()
      document.documentElement.style.cursor = ''
      wall.current = null
    }
  }, [specs])

  const access = useMemo(() => ({ wall, current }), [current])

  return (
    <WallContext value={access}>
      <div className="journey" data-light={isLight} data-ready={isReady}>
        <canvas ref={canvas} className="wall-canvas" aria-hidden />
        <div ref={tags} className="wall-tags" aria-hidden />
        {children}
      </div>
    </WallContext>
  )
}
