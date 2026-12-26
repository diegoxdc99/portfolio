import type { Field } from '../field'
import { WALL } from '../palette'
import type { Stage } from '../stage'
import type { Pose, Scene } from '../types'

const DAYS = 7
const DOSES_PER_DAY = 3
const STEP_X = 0.29
const STEP_Y = 0.42
const RADIUS = 0.108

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

  draw(stage: Stage, _field: Field, time: number): void {
    stage.clear(WALL.pin, 0.02)
    stage.rect(0, 0, 2.16, 1.42, { height: 0.26, color: '#6b717a' }, 0.13)
    const next = this.taken.indexOf(false)
    DOSES.forEach(({ x, y }, index) => {
      const lift = index === this.over ? 0.14 : 0
      stage.disc(x, y, RADIUS + 0.026, { height: 0.36, color: WALL.steel })
      // An empty pocket stays as a hole with its edge.
      if (this.taken[index]) return stage.disc(x, y, RADIUS, { height: 0.03 + lift, color: WALL.pinDeep })
      const glow = index === next ? 0.6 + 0.2 * Math.sin(time * 2.4) : 0
      stage.disc(x, y, RADIUS, { height: 0.76 + lift, dome: 0.24, color: WALL.ceramic, glow })
      // The line that splits a tablet in two.
      stage.rect(x, y, RADIUS * 1.5, 0.016, { height: 0.6 + lift, color: WALL.steel, glow })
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
