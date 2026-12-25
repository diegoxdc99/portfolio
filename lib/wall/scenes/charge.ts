import { WALL } from '../palette'
import type { Stage } from '../stage'
import type { Pose, Scene } from '../types'

/** The number of charges. It goes from 0 to 1 and stays there. */
export class ChargeScene implements Scene {
  readonly pose: Pose = { tilt: 0.55, turn: -0.22, pan: 0, distance: 0.98, x: 0, y: 0 }
  private isPaid = false
  private heat = 0

  /** Returns false when the purchase was already charged. */
  pay(): boolean {
    const isFirst = !this.isPaid
    this.isPaid = true
    this.heat = Math.max(this.heat, isFirst ? 1 : 0.35)
    return isFirst
  }

  reset(): void {
    this.isPaid = false
    this.heat = 0
  }

  draw(stage: Stage, _time: number, delta: number): void {
    this.heat = Math.max(0, this.heat - delta * 0.55)
    stage.clear(WALL.pin, 0.02)
    for (let i = 0; i < 4; i++) {
      stage.rect(0, 0, 2 - i * 0.07, 2 - i * 0.07, { height: i % 2 ? 0.05 : 0.16, color: i % 2 ? WALL.pinDeep : WALL.pin })
    }
    // The font draws a barred zero, so the letter takes its place.
    stage.text(this.isPaid ? '1' : 'O', 0, 0, 1.9, {
      height: this.isPaid ? 0.95 : 0.4,
      color: this.isPaid ? WALL.ceramic : '#6d7178',
      glow: this.isPaid ? this.heat * 0.6 : 0,
    })
  }
}
