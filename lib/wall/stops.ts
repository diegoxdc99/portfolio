/** A section of the main page and the scroll position where it takes over. */
export interface Stop {
  id: string
  scene: string
  /** Place among the sections that share a scene. */
  step: number
  start: number
}

/** Whether the sections overlap and change in place. On very short screens they scroll as usual. */
export function areStopsStacked(): boolean {
  const section = document.querySelector('[data-scene]')
  return section !== null && getComputedStyle(section).marginBottom !== '0px'
}

/** Reads the sections of the page. Where they do not overlap, each one takes over halfway up the screen. */
export function readStops(): Stop[] {
  const early = areStopsStacked() ? 0 : window.innerHeight / 2
  return [...document.querySelectorAll<HTMLElement>('[data-scene]')].map((element) => ({
    id: element.id,
    scene: element.dataset.scene ?? '',
    step: Number(element.dataset.step ?? 0),
    start: element.getBoundingClientRect().top + window.scrollY - early,
  }))
}

/** Index of the section on screen. Links can stop a fraction of a pixel early. */
export function currentStop(stops: Pick<Stop, 'start'>[], scroll: number): number {
  return Math.max(0, stops.findLastIndex(({ start }) => start <= scroll + 2))
}

/** Part of the screen before and after each change in which the wall travels. */
const TRAVEL = { far: 0.22, near: 0.27 }

/** Starts and ends very slowly, so each section stays in its place for most of the scroll. */
const smooth = (t: number) => t * t * t * (t * (6 * t - 15) + 10)

export interface Trip {
  /** Section on screen. */
  current: Stop
  from: Stop
  to: Stop
  /** From 0 to 1 between those two. The wall rests on each section and moves around the changes. */
  progress: number
}

/** Where the scroll is between two sections. */
export function findTrip(stops: Stop[], scroll: number, screen: number): Trip | null {
  const index = currentStop(stops, scroll)
  const current = stops[index]
  if (!current) return null
  const [previous, next] = [stops[index - 1], stops[index + 1]]
  const reachTo = (a: Stop, b: Stop) => screen * (a.scene === b.scene ? TRAVEL.near : TRAVEL.far)
  const isLeaving = next !== undefined && next.start - scroll < reachTo(current, next)
  // Nothing comes before the first section, so the wall is already at rest.
  if (!isLeaving && !previous) return { current, from: current, to: current, progress: 1 }
  const [from, to] = isLeaving ? [current, next] : [previous, current]
  const reach = reachTo(from, to)
  return { current, from, to, progress: smooth(Math.max(0, Math.min(1, (scroll - to.start + reach) / (reach * 2)))) }
}
