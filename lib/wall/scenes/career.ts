import type { Emblem } from '@/types'
import type { Field } from '../field'
import { WALL } from '../palette'
import type { Stage } from '../stage'
import type { Pose, Scene } from '../types'
import { EMBLEMS, type EmblemState } from './emblems'

/** Distance from one job to the next, in picture units. */
const GAP = 2.7
/** Half the height of a symbol. */
const REACH = 1.05

export interface Job {
  emblem: Emblem
  /** Year in which it started. */
  year: string
}

/**
 * Ten years of work on one strip that scrolls through the pins, from today to the first job.
 * Each job is a symbol of its business. On purpose it shows no services, connections or
 * vendors: nothing about how a client's system is built.
 */
export class CareerScene implements Scene {
  readonly firmness = 3
  /** Position on the strip: 1.5 is halfway between the second and the third job. */
  private at = 0
  private goal = 0
  private readonly states: EmblemState[]

  constructor(
    private readonly jobs: Job[],
    private readonly isCalm: boolean,
  ) {
    this.states = jobs.map(() => ({ time: 2.6, isOn: true, over: null }))
  }

  /** The camera leans to the other side on each job, so it always travels. */
  get pose(): Pose {
    return { tilt: 0.52, turn: 0.15 * Math.cos(this.at * Math.PI), pan: 0, distance: 1.03, x: 0, y: 0 }
  }

  scrub(step: number): void {
    this.goal = step
  }

  enter(): void {
    this.at = this.goal
  }

  draw(stage: Stage, _field: Field, _time: number, delta: number): void {
    // The strip has its own inertia, so the steps of a mouse wheel do not show.
    this.at += (this.goal - this.at) * (this.isCalm ? 1 : 1 - Math.exp(-delta * 7))
    stage.clear(WALL.pin, 0.02)
    this.jobs.forEach(({ emblem, year }, index) => {
      const shift = (index - this.at) * GAP
      if (Math.abs(shift) > GAP * 1.2) return
      const state = this.states[index]
      if (state.isOn && !this.isCalm) state.time += delta
      stage.shift = shift
      EMBLEMS[emblem](stage, state)
      // The font draws a barred zero, so the letter takes its place.
      stage.text(year.replaceAll('0', 'O'), 0, GAP / 2, 0.42, { height: 0.24, color: WALL.steel })
    })
    stage.shift = 0
  }

  hover(x: number, y: number): boolean {
    let isOver = false
    this.states.forEach((state, index) => {
      const own = y - (index - this.at) * GAP
      const isInside = Math.max(Math.abs(x), Math.abs(own)) < REACH
      state.over = isInside ? { x, y: own } : null
      isOver ||= isInside
    })
    return isOver
  }

  /** A click stops the symbol, another one starts it again. */
  hit(): void {
    const state = this.states.find(({ over }) => over)
    if (state) state.isOn = !state.isOn
  }
}
