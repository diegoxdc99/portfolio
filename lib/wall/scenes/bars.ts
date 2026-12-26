import type { Field } from '../field'
import { WALL } from '../palette'
import type { Stage } from '../stage'
import type { Bar, Pose, Scene, Tag } from '../types'

const TOP = -0.94
const BOTTOM = 0.8
const HEIGHT = 0.5
/** Where the timeline starts and how long it is. Narrow screens keep more room for the names. */
const PLACE = { wide: { left: -0.62, length: 1.36 }, narrow: { left: -0.4, length: 0.98 } }

/** A timeline of raised bars, from the first job to today. */
export class BarsScene implements Scene {
  readonly pose: Pose = { tilt: 0.62, turn: 0.12, pan: 0, distance: 1, x: 0, y: 0 }
  private over = -1
  private place = PLACE.wide
  private readonly lifts: number[]

  constructor(
    private readonly bars: Bar[],
    private readonly ends: [string, string],
  ) {
    this.lifts = bars.map(() => 0)
  }

  hover(x: number, y: number): boolean {
    const { left, length } = this.place
    const row = Math.floor(((y - TOP) / (BOTTOM - TOP)) * this.bars.length)
    this.over = x > left - 0.4 && x < left + length && row >= 0 && row < this.bars.length ? row : -1
    return false
  }

  draw(stage: Stage, _field: Field, time: number, delta: number): void {
    this.place = stage.layout.isWide ? PLACE.wide : PLACE.narrow
    const { left, length } = this.place
    stage.clear(WALL.pin, 0.02)
    const thick = ((BOTTOM - TOP) / this.bars.length) * 0.6
    this.bars.forEach(({ from, to, spans, isCurrent }, index) => {
      const y = this.rowAt(index)
      this.lifts[index] += ((index === this.over ? 0.26 : 0) - this.lifts[index]) * Math.min(1, delta * 14)
      const height = HEIGHT + this.lifts[index]
      stage.rect(left + length / 2, y, length, thick * 0.3, { height: 0.07, color: WALL.pinDeep })
      for (const span of spans) {
        const width = length * (span.to - span.from)
        const paint = { height, dome: 0.1, color: isCurrent ? WALL.ceramic : WALL.steel }
        stage.rect(left + length * span.from + width / 2, y, width, thick, paint, 0.04)
      }
      if (!isCurrent || to <= from) return
      const glow = 0.55 + 0.25 * Math.sin(time * 2 - index * 0.6)
      stage.rect(left + length * to - 0.025, y, 0.05, thick, { height: height + 0.06, glow, color: WALL.ceramic })
    })
  }

  tags(): Tag[] {
    const [first, last] = this.ends
    const { left, length } = this.place
    return [
      ...this.bars.flatMap(({ name, from, to, time }, index): Tag[] => {
        const y = this.rowAt(index)
        // Names sit next to what is beside them: the bar, or the groove when the bar starts later.
        return [
          { id: `${name}-name`, text: name, x: left - 0.06, y, height: from > 0 ? 0.07 : HEIGHT, align: 'end' },
          { id: `${name}-time`, text: time, x: left + length * to + 0.05, y, height: HEIGHT, align: 'start' },
        ]
      }),
      { id: 'first', text: first, x: left, y: BOTTOM + 0.14, height: 0, align: 'start' },
      { id: 'last', text: last, x: left + length, y: BOTTOM + 0.14, height: 0, align: 'end' },
    ]
  }

  private rowAt(index: number): number {
    return TOP + (index + 0.5) * ((BOTTOM - TOP) / this.bars.length)
  }
}
