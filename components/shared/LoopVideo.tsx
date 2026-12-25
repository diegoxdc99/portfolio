'use client'

import { useLoopVideo } from '@/hooks/useLoopVideo'

interface LoopVideoProps {
  /** File name in public/project, without extension. */
  id: string
  /** When false only the cover is shown. */
  isPlaying?: boolean
  className?: string
}

/** Silent clip over its cover. The clip only downloads and plays while it is on screen. */
export default function LoopVideo({ id, isPlaying = true, className = '' }: LoopVideoProps) {
  const video = useLoopVideo(isPlaying)

  return (
    <>
      {/* A plain lazy image: the covers are already optimized and a poster would load at once. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/project/${id}.webp`} alt="" loading="lazy" className={`loop-media ${className}`} />
      {isPlaying && (
        <video
          ref={video}
          src={`/project/${id}.mp4`}
          preload="none"
          muted
          loop
          playsInline
          aria-hidden
          tabIndex={-1}
          className={`loop-media ${className}`}
        />
      )}
    </>
  )
}
