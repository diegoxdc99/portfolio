import { WALL } from '../palette'
import type { Stage } from '../stage'
import type { Pose, Scene } from '../types'

/** The answer to the request that started on the first screen. */
export class OkScene implements Scene {
  readonly pose: Pose = { tilt: 0.42, turn: -0.2, pan: 0, distance: 1.02, x: 0, y: 0 }
  readonly isLight = true

  draw(stage: Stage): void {
    stage.clear(WALL.ceramic, 0.03)
    // The font draws a barred zero, so the letter takes its place.
    stage.text('2OO', 0, -0.36, 0.98, { height: 0.9, color: WALL.ink })
    stage.text('OK', 0, 0.5, 0.98, { height: 0.6, color: '#f4f5f6' })
  }
}
