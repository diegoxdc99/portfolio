import { WALL } from '../palette'
import type { Stage } from '../stage'
import type { Bar, Pose, Scene, Tag } from '../types'

const LEFT = -0.62
const LENGTH = 1.36
const TOP = -0.94
const BOTTOM = 0.8
const HEIGHT = 0.5

/** A timeline of raised bars, from the first job to today. */
export class BarsScene implements Scene {
  readonly pose: Pose = { tilt: 0.62, turn: 0.12, pan: 0, distance: 1, x: 0, y: 0 }
  private over = -1
  private readonly lifts: number[]

  constructor(
    private readonly bars: Bar[],
    private readonly ends: [string, string],
  ) {
    this.lifts = bars.map(() => 0)
  }

  hover(x: number, y: number): boolean {
    const row = Math.floor(((y - TOP) / (BOTTOM - TOP)) * this.bars.length)
    this.over = x > LEFT - 0.4 && x < LEFT + LENGTH && row >= 0 && row < this.bars.length ? row : -1
    return false
  }

  draw(stage: Stage, time: number, delta: number): void {
    stage.clear(WALL.pin, 0.02)
    const thick = ((BOTTOM - TOP) / this.bars.length) * 0.58
    this.bars.forEach(({ from, to, isCurrent }, index) => {
      const y = this.rowAt(index)
      this.lifts[index] += ((index === this.over ? 0.26 : 0) - this.lifts[index]) * Math.min(1, delta * 14)
      const height = HEIGHT + this.lifts[index]
      stage.rect(LEFT + LENGTH / 2, y, LENGTH, thick * 0.34, { height: 0.07, color: WALL.pinDeep })
      const width = LENGTH * (to - from)
      stage.rect(LEFT + LENGTH * from + width / 2, y, width, thick, {
        height,
        color: isCurrent ? WALL.ceramic : '#7b8087',
      })
      if (!isCurrent) return
      const glow = 0.55 + 0.25 * Math.sin(time * 2 - index * 0.6)
      stage.rect(LEFT + LENGTH * to - 0.02, y, 0.05, thick, { height: height + 0.08, glow, color: WALL.ceramic })
    })
  }

  tags(): Tag[] {
    const [first, last] = this.ends
    return [
      ...this.bars.flatMap(({ name, from, to, time }, index): Tag[] => {
        const [y, height] = [this.rowAt(index), HEIGHT]
        // Names sit next to what is beside them: the bar, or the groove when the bar starts later.
        const nameHeight = from > 0 ? 0.07 : HEIGHT
        return [
          { id: `${name}-name`, text: name, x: LEFT - 0.06, y, height: nameHeight, align: 'end' },
          { id: `${name}-time`, text: time, x: LEFT + LENGTH * to + 0.05, y, height, align: 'start' },
        ]
      }),
      { id: 'first', text: first, x: LEFT, y: BOTTOM + 0.14, height: 0, align: 'start' },
      { id: 'last', text: last, x: LEFT + LENGTH, y: BOTTOM + 0.14, height: 0, align: 'end' },
    ]
  }

  private rowAt(index: number): number {
    return TOP + (index + 0.5) * ((BOTTOM - TOP) / this.bars.length)
  }
}
