'use client'

import { useEffect, useRef, useState } from 'react'
import { mountEngraving } from '@/lib/engraving/mount'
import { prefersReducedMotion } from '@/lib/motion'

type State = 'waiting' | 'engraved' | 'photo'

/** The portrait drawn with lines. The photo stays for browsers that cannot draw it. */
export default function Engraving({ src, depthSrc, alt }: { src: string; depthSrc: string; alt: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const photo = useRef<HTMLImageElement>(null)
  const [state, setState] = useState<State>('waiting')

  useEffect(() => {
    if (!canvas.current || !photo.current) return
    return mountEngraving({
      canvas: canvas.current,
      photo: photo.current,
      depthSrc,
      isCalm: prefersReducedMotion(),
      onReady: () => setState('engraved'),
      onFail: () => setState('photo'),
    })
  }, [depthSrc])

  return (
    <div className="engraving" data-state={state}>
      {/* The engraving reads the pixels of this same image, so it is only downloaded once. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={photo} src={src} alt={alt} width={400} height={400} />
      <canvas ref={canvas} aria-hidden />
      <noscript>
        <style>{'.engraving img { opacity: 1 }'}</style>
      </noscript>
    </div>
  )
}
