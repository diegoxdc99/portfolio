import type { Pose } from './types'

interface Stop {
  id: string
  center: number
}

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Turns the scroll position into the current scene and camera pose. */
export class Journey {
  private stops: Stop[] = []

  measure(): void {
    this.stops = [...document.querySelectorAll<HTMLElement>('[data-scene]')].map((element) => {
      const box = element.getBoundingClientRect()
      return { id: element.dataset.scene ?? '', center: box.top + window.scrollY + box.height / 2 }
    })
  }

  read(poseOf: (id: string) => Pose | undefined, out: Pose): string {
    const middle = window.scrollY + window.innerHeight / 2
    const after = this.stops.findIndex(({ center }) => center > middle)
    const next = this.stops[after === -1 ? this.stops.length - 1 : after]
    const previous = this.stops[after === -1 ? this.stops.length - 1 : Math.max(0, after - 1)]
    if (!next || !previous) return ''

    const span = next.center - previous.center
    const share = span ? (middle - previous.center) / span : 0
    // The camera rests around each stop and travels in between.
    const travel = smooth(Math.max(0, Math.min(1, (share - 0.25) / 0.5)))
    const from = poseOf(previous.id)
    const to = poseOf(next.id)
    if (from && to) {
      for (const key of ['tilt', 'turn', 'pan', 'distance', 'x', 'y'] as const) {
        out[key] = from[key] + (to[key] - from[key]) * travel
      }
      // It flies over the wall instead of sliding along it.
      out.tilt += Math.sin(travel * Math.PI) * 0.16
      out.distance -= Math.sin(travel * Math.PI) * 0.14
    }
    return share < 0.5 ? previous.id : next.id
  }
}
