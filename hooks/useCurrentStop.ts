import { useEffect, useState } from 'react'
import { currentStop, readStops, type Stop } from '@/lib/wall/stops'

/** Id of the section on screen. */
export function useCurrentStop(first: string): string {
  const [id, setId] = useState(first)

  useEffect(() => {
    let stops: Stop[] = []
    const update = () => setId(stops[currentStop(stops, window.scrollY)]?.id ?? first)
    const measure = () => {
      stops = readStops()
      update()
    }
    // The keyboard can reach a link of a section that is not on screen yet.
    const follow = ({ target }: FocusEvent) => {
      const section = target instanceof Element ? target.closest('[data-scene]') : null
      const stop = stops.find((item) => item.id === section?.id)
      if (!stop || stop === stops[currentStop(stops, window.scrollY)]) return
      // A frame later, so it replaces the scroll that the browser starts on its own.
      requestAnimationFrame(() => section?.scrollIntoView({ behavior: 'instant' }))
    }
    const sizes = new ResizeObserver(measure)
    sizes.observe(document.body)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', measure)
    document.addEventListener('focusin', follow)
    return () => {
      sizes.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', measure)
      document.removeEventListener('focusin', follow)
    }
  }, [first])

  return id
}
