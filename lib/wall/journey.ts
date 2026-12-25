import { currentStop, readStops, type Stop } from './stops'
import type { Pose } from './types'

/** Part of the screen before and after each change of scene in which the camera travels. */
const TRAVEL = 0.22

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Turns the scroll position into the current scene and camera pose. */
export class Journey {
  private stops: Stop[] = []

  measure(): void {
    this.stops = readStops()
  }

  read(poseOf: (scene: string) => Pose | undefined, out: Pose): string {
    const index = currentStop(this.stops)
    const current = this.stops[index]
    if (!current) return ''

    // The camera rests on each scene and travels around the closest change.
    const reach = window.innerHeight * TRAVEL
    const next = this.stops[index + 1]
    const isLeaving = next !== undefined && next.start - window.scrollY < reach
    const change = isLeaving ? next : current
    const previous = isLeaving ? current : (this.stops[index - 1] ?? current)
    const travel = smooth(Math.max(0, Math.min(1, (window.scrollY - change.start + reach) / (reach * 2))))
    const from = poseOf(previous.scene)
    const to = poseOf(change.scene)
    if (from && to) {
      for (const key of ['tilt', 'turn', 'pan', 'distance', 'x', 'y'] as const) {
        out[key] = from[key] + (to[key] - from[key]) * travel
      }
      // It flies over the wall instead of sliding along it.
      if (previous.scene !== change.scene) {
        out.tilt += Math.sin(travel * Math.PI) * 0.16
        out.distance -= Math.sin(travel * Math.PI) * 0.14
      }
    }
    return current.scene
  }
}
