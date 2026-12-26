import { findTrip, readStops, type Stop } from './stops'
import type { Pose, Scene } from './types'

const POSE_KEYS = ['tilt', 'turn', 'pan', 'distance', 'x', 'y'] as const

/** Turns the scroll position into the current scene and camera pose. */
export class Journey {
  private stops: Stop[] = []

  constructor(private readonly scenes: ReadonlyMap<string, Scene>) {}

  measure(): void {
    this.stops = readStops()
  }

  /** Returns the id of the scene on screen, and writes where the camera should be. */
  read(out: Pose): string {
    const trip = findTrip(this.stops, window.scrollY, window.innerHeight)
    if (!trip) return ''
    const { current, from, to, progress } = trip
    const [first, second] = [this.scenes.get(from.scene), this.scenes.get(to.scene)]
    const isSame = from.scene === to.scene
    this.scenes.get(current.scene)?.scrub?.(isSame ? from.step + (to.step - from.step) * progress : current.step)
    if (first && second) {
      const [a, b] = [first.pose, second.pose]
      for (const key of POSE_KEYS) out[key] = a[key] + (b[key] - a[key]) * progress
      // It flies over the wall instead of sliding along it.
      const flight = isSame ? 0.4 : 1
      out.tilt += Math.sin(progress * Math.PI) * 0.16 * flight
      out.distance -= Math.sin(progress * Math.PI) * 0.14 * flight
    }
    return current.scene
  }
}
