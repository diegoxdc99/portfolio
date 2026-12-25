import { WALL } from '../palette'
import type { Stage } from '../stage'
import type { Pose, Scene } from '../types'

const DAYS = 7
const DOSES_PER_DAY = 3
const STEP_X = 0.29
const STEP_Y = 0.42
const RADIUS = 0.105
const STEEL = '#7d838b'

const DOSES = Array.from({ length: DAYS * DOSES_PER_DAY }, (_, index) => ({
  x: (Math.floor(index / DOSES_PER_DAY) - (DAYS - 1) / 2) * STEP_X,
  y: ((index % DOSES_PER_DAY) - (DOSES_PER_DAY - 1) / 2) * STEP_Y,
}))

/** The dose under a point, or -1. */
function doseAt(x: number, y: number): number {
  return DOSES.findIndex((dose) => Math.abs(dose.x - x) < STEP_X / 2 && Math.abs(dose.y - y) < STEP_Y / 2)
}

/** A blister pack with a week of treatment: one column per day, one dose every 8 hours. */
export class DosesScene implements Scene {
  readonly pose: Pose = { tilt: 0.5, turn: 0.18, pan: 0, distance: 1, x: 0, y: 0 }
  private readonly taken = DOSES.map((_, index) => index < 7)
  private over = -1

  draw(stage: Stage, time: number): void {
    stage.clear(WALL.pin, 0.02)
    stage.rect(0, 0, 2.16, 1.4, { height: 0.34, color: STEEL })
    stage.rect(0, 0, 2.08, 1.32, { height: 0.24, color: WALL.pinDeep })
    const next = this.taken.indexOf(false)
    DOSES.forEach(({ x, y }, index) => {
      const isNext = index === next
      const lift = index === this.over ? 0.14 : 0
      // An empty pocket stays as a hole with its edge.
      stage.disc(x, y, RADIUS + 0.025, { height: 0.34, color: STEEL })
      if (this.taken[index]) stage.disc(x, y, RADIUS, { height: 0.02 + lift, color: WALL.pinDeep })
      else {
        stage.disc(x, y, RADIUS, {
          height: 0.72 + lift,
          color: WALL.ceramic,
          glow: isNext ? 0.6 + 0.2 * Math.sin(time * 2.4) : 0,
        })
      }
    })
  }

  hover(x: number, y: number): boolean {
    this.over = doseAt(x, y)
    return this.over !== -1
  }

  /** Takes the dose, or puts it back. */
  hit(x: number, y: number): void {
    const index = doseAt(x, y)
    if (index !== -1) this.taken[index] = !this.taken[index]
  }
}
