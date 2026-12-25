/** A section of the main page and the scroll position where it takes over. */
export interface Stop {
  id: string
  scene: string
  start: number
}

/** Reads the sections of the page. Where they do not overlap, each one takes over halfway up the screen. */
export function readStops(): Stop[] {
  const sections = [...document.querySelectorAll<HTMLElement>('[data-scene]')]
  const isStacked = sections.length > 0 && getComputedStyle(sections[0]).marginBottom !== '0px'
  const early = isStacked ? 0 : window.innerHeight / 2
  return sections.map((element) => ({
    id: element.id,
    scene: element.dataset.scene ?? '',
    start: element.getBoundingClientRect().top + window.scrollY - early,
  }))
}

/** Index of the section on screen. Links can stop a fraction of a pixel early. */
export function currentStop(stops: Stop[]): number {
  return Math.max(0, stops.findLastIndex(({ start }) => start <= window.scrollY + 2))
}
