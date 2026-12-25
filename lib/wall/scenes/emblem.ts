import type { Emblem } from '@/types'
import type { Stage } from '../stage'
import type { Pose, Scene } from '../types'
import { EMBLEMS, type EmblemState } from './emblems'

/**
 * A symbol of the business behind each job. On purpose it shows no services,
 * connections or vendors: nothing about how a client's system is built.
 */
export class EmblemScene implements Scene {
  readonly pose: Pose
  private readonly state: EmblemState = { time: 2.6, isOn: true, over: null }

  constructor(
    private readonly emblem: Emblem,
    index: number,
    private readonly isCalm: boolean,
  ) {
    // Neighbouring jobs lean to opposite sides, so the camera always travels.
    const side = index % 2 ? -1 : 1
    this.pose = { tilt: 0.56, turn: 0.2 * side, pan: 0, distance: 1.02, x: 0, y: 0 }
  }

  draw(stage: Stage, _time: number, delta: number): void {
    if (this.state.isOn && !this.isCalm) this.state.time += delta
    EMBLEMS[this.emblem](stage, this.state)
  }

  hover(x: number, y: number): boolean {
    const isOver = Math.max(Math.abs(x), Math.abs(y)) < 1.05
    this.state.over = isOver ? { x, y } : null
    return isOver
  }

  /** A click stops the symbol, another one starts it again. */
  hit(x: number, y: number): void {
    if (Math.max(Math.abs(x), Math.abs(y)) < 1.05) this.state.isOn = !this.state.isOn
  }
}
