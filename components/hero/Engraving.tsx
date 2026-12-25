'use client'

import { useEffect, useRef, useState } from 'react'
import { mountEngraving } from '@/lib/engraving/mount'
import { prefersReducedMotion } from '@/lib/motion'

interface EngravingProps {
  /** Real photo, shown when the browser cannot draw. */
  photoSrc: string
  largeSrc: string
  depthSrc: string
  alt: string
}

type State = 'waiting' | 'engraved' | 'photo'

/** The portrait drawn with lines. The photo stays for browsers that cannot draw it. */
export default function Engraving({ photoSrc, largeSrc, depthSrc, alt }: EngravingProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<State>('waiting')

  useEffect(() => {
    if (!canvas.current) return
    return mountEngraving({
      canvas: canvas.current,
      photoSrc: largeSrc,
      depthSrc,
      isCalm: prefersReducedMotion(),
      onReady: () => setState('engraved'),
      onFail: () => setState('photo'),
    })
  }, [largeSrc, depthSrc])

  return (
    <div className="engraving" data-state={state}>
      {/* A plain image: it is tiny and most visitors never see it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photoSrc} alt={alt} width={400} height={400} />
      <canvas ref={canvas} aria-hidden />
      <noscript>
        <style>{'.engraving img { opacity: 1 }'}</style>
      </noscript>
    </div>
  )
}
