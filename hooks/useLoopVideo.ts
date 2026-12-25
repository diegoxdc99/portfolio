import { useEffect, useRef, type RefObject } from 'react'
import { prefersReducedMotion } from '@/lib/motion'
import { whenIdle } from '@/lib/idle'

export function useLoopVideo(isPlaying: boolean): RefObject<HTMLVideoElement | null> {
  const video = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const element = video.current
    if (!element || !isPlaying || prefersReducedMotion()) return
    const observer = new IntersectionObserver(([entry]) => {
      // The browser may refuse to play, for example in low power mode. The cover stays.
      if (entry.isIntersecting) element.play().catch(() => {})
      else element.pause()
    })
    const cancel = whenIdle(() => observer.observe(element))
    return () => {
      cancel()
      observer.disconnect()
      element.pause()
    }
  }, [isPlaying])

  return video
}
