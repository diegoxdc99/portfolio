import { useEffect } from 'react'
import { areStopsStacked } from '@/lib/wall/stops'

const STEPS: Record<string, number> = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }
/** A key that is held down should not skip sections. */
const PAUSE = 320

/** Arrows, space and page keys go from section to section. The wheel and the finger stay native. */
export function useStepKeys(stops: { id: string }[], current: string): void {
  useEffect(() => {
    let last = 0
    const handleKey = (event: KeyboardEvent) => {
      const { key, target, timeStamp } = event
      const step = key === ' ' && event.shiftKey ? -1 : STEPS[key]
      if (!step || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      const own = key === ' ' ? 'a, button, dialog' : 'dialog'
      if ((target instanceof Element && target.closest(own)) || !areStopsStacked()) return
      const next = stops[stops.findIndex(({ id }) => id === current) + step]
      if (!next) return
      event.preventDefault()
      if (timeStamp - last < PAUSE) return
      last = timeStamp
      document.getElementById(next.id)?.scrollIntoView()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [stops, current])
}
