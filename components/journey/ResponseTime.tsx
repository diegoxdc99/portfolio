'use client'

import { useSyncExternalStore } from 'react'
import { responseTime } from '@/data/journey'
import type { Language } from '@/types'

const neverChanges = () => () => {}

/** Milliseconds that the server took to answer the request of this very visit. */
function readVisit(): number {
  const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return visit ? visit.responseStart - visit.requestStart : 0
}

/** The "200 OK" of the wall is true, and this is the proof. */
export default function ResponseTime({ lang }: { lang: Language }) {
  const time = useSyncExternalStore(neverChanges, readVisit, () => 0)
  return time > 0 ? <span className="tabular-nums">{responseTime(time, lang)}</span> : null
}
