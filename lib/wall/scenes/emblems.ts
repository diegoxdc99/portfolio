import type { Emblem } from '@/types'
import { WALL } from '../palette'
import type { Paint, Stage } from '../stage'

export interface EmblemState {
  time: number
  isOn: boolean
  over: { x: number; y: number } | null
}

const { ceramic, steel, pin, pinDeep } = WALL

/** How much a piece rises when the pointer is close. */
function lift({ over }: EmblemState, x: number, y: number, reach = 0.34): number {
  if (!over) return 0
  return 0.22 * Math.max(0, 1 - Math.hypot(over.x - x, over.y - y) / reach)
}

/** A number from 0 to 1 that is always the same for the same place. */
const random = (a: number, b: number) => {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return value - Math.floor(value)
}

const TILES = Array.from({ length: 15 * 17 }, (_, i) => {
  const [col, row] = [i % 15, Math.floor(i / 15)]
  return { x: (col - 7) * 0.18, y: (row - 8) * 0.122, phase: random(col, row) }
})

/** Streaming at scale: hundreds of screens, and each one lights up when it renews. */
function play(stage: Stage, state: EmblemState): void {
  for (const { x, y, phase } of TILES) {
    const renewal = Math.exp(-((state.time * 0.17 + phase) % 1) * 26)
    const swell = 0.5 + 0.5 * Math.sin(x * 2.4 + y * 1.9 - state.time * 1.2)
    stage.rect(x, y, 0.145, 0.087, {
      height: 0.13 + swell * 0.07 + renewal * 0.16 + lift(state, x, y),
      color: renewal > 0.3 ? ceramic : '#5b6068',
      glow: renewal * 0.85,
    })
  }
  const height = 0.74 + lift(state, 0, 0, 0.7)
  const paint = { height, color: ceramic }
  if (state.isOn) stage.polygon([[-0.44, -0.62], [0.68, 0], [-0.44, 0.62]], paint, 0.11)
  else for (const x of [-0.24, 0.24]) stage.rect(x, 0, 0.28, 1.08, paint, 0.06)
}

/** Subscriptions: the month goes by and the billing day lights up. */
function calendar(stage: Stage, state: EmblemState): void {
  stage.rect(0, 0, 2, 1.96, { height: 0.14, color: '#4d525a' }, 0.14)
  stage.rect(0, -0.78, 1.78, 0.2, { height: 0.5, dome: 0.06, color: steel }, 0.06)
  const today = (state.time * 7) % 44
  for (let day = 0; day < 35; day++) {
    const x = -0.762 + (day % 7) * 0.254
    const y = -0.47 + Math.floor(day / 7) * 0.302
    const isPast = day <= today
    const isBilling = day === 17
    stage.rect(x, y, 0.2, 0.236, {
      height: (isPast ? 0.42 : 0.2) + (isPast && isBilling ? 0.32 : 0) + lift(state, x, y),
      color: isPast ? ceramic : steel,
      glow: isPast && isBilling ? 0.75 : Math.max(0, 0.6 - Math.abs(today - day) * 0.4),
    }, 0.045)
  }
}

/** Side view of a car on its road. It rises from the wall at one end and sinks at the other. */
function car(stage: Stage, state: EmblemState, x: number, y: number): void {
  const out = Math.min(1, Math.max(0, (0.66 - Math.abs(x)) / 0.16))
  const up = lift(state, x, y - 0.12, 0.5)
  const at = (height: number, color: string, glow = 0): Paint => ({ height: (height + up) * out, color, glow: glow * out })
  stage.polygon([[x - 0.3, y - 0.12], [x - 0.17, y - 0.34], [x + 0.12, y - 0.34], [x + 0.29, y - 0.12]], at(0.52, ceramic), 0.06)
  stage.polygon([[x - 0.2, y - 0.18], [x - 0.13, y - 0.29], [x - 0.045, y - 0.29], [x - 0.045, y - 0.18]], at(0.4, pinDeep), 0.015)
  stage.polygon([[x + 0.005, y - 0.18], [x + 0.005, y - 0.29], [x + 0.095, y - 0.29], [x + 0.185, y - 0.18]], at(0.4, pinDeep), 0.015)
  stage.rect(x, y - 0.09, 0.84, 0.17, { ...at(0.62, ceramic), dome: 0.12 * out }, 0.07)
  for (const wheel of [-0.23, 0.24]) {
    stage.disc(x + wheel, y - 0.01, 0.092, at(0.72, pinDeep))
    stage.disc(x + wheel, y - 0.01, 0.04, at(0.78, steel))
  }
  stage.rect(x + 0.385, y - 0.1, 0.035, 0.05, at(0.66, ceramic, 0.95))
}

/** Digital wallet on top, vehicles below. */
function card(stage: Stage, state: EmblemState): void {
  stage.rect(0, -0.34, 1.96, 1.2, { height: 0.4, color: '#6b717a' }, 0.13)
  const chip = 0.56 + lift(state, -0.66, -0.52)
  stage.rect(-0.66, -0.52, 0.32, 0.25, { height: chip, color: ceramic }, 0.05)
  for (const y of [-0.56, -0.48]) stage.rect(-0.66, y, 0.32, 0.014, { height: chip - 0.1, color: steel })
  stage.rect(-0.66, -0.52, 0.014, 0.25, { height: chip - 0.1, color: steel })
  for (let i = 0; i < 16; i++) {
    const x = -0.79 + i * 0.09 + Math.floor(i / 4) * 0.075
    const wave = Math.max(0, Math.sin(state.time * 2.4 - i * 0.42))
    stage.disc(x, -0.1, 0.033, {
      height: 0.52 + wave * 0.16 + lift(state, x, -0.1),
      color: ceramic,
      glow: wave ** 4 * 0.8,
    })
  }
  stage.rect(-0.5, 0.1, 0.64, 0.05, { height: 0.5, color: steel }, 0.02)
  stage.rect(0.72, 0.1, 0.26, 0.05, { height: 0.5, color: steel }, 0.02)
  stage.rect(0, 0.9, 2, 0.03, { height: 0.16, color: steel })
  car(stage, state, ((state.time * 0.2 + 0.7) % 1.36) - 0.68, 0.8)
}

/** Business analytics: a field of figures that never stops, with its highest point in amber. */
function bars(stage: Stage, state: EmblemState): void {
  const columns = Array.from({ length: 9 * 7 }, (_, i) => {
    const [x, y] = [(i % 9) - 4, Math.floor(i / 9) - 3]
    const value = 0.46 + 0.3 * Math.sin(state.time * 0.8 + x * 0.75 + y * 0.35) + 0.24 * Math.sin(state.time * 0.55 - y * 0.95 + x * 0.3)
    return { x: x * 0.235, y: y * 0.29, value: Math.max(0.04, value) }
  })
  const highest = Math.max(...columns.map(({ value }) => value))
  for (const { x, y, value } of columns) {
    const isHighest = value === highest
    const height = 0.1 + value * 0.72 + lift(state, x, y)
    const shade = Math.round(92 + value * 118)
    stage.rect(x, y, 0.175, 0.215, { height, color: `rgb(${shade} ${shade + 3} ${shade + 8})`, glow: isHighest ? 0.8 : 0 }, 0.03)
  }
}

/** Virtual assistants: one side writes, the other answers. */
function chat(stage: Stage, state: EmblemState): void {
  const first = 0.48 + lift(state, -0.25, -0.45, 0.8) * 0.6
  stage.polygon([[-0.92, -0.2], [-0.5, -0.2], [-0.92, 0.2]], { height: first, color: ceramic }, 0.03)
  stage.rect(-0.22, -0.5, 1.52, 0.84, { height: first, dome: 0.05, color: ceramic }, 0.2)
  for (const [y, width] of [[-0.68, 1.12], [-0.5, 1.12], [-0.32, 0.64]]) {
    stage.rect(-0.78 + width / 2, y, width, 0.07, { height: first - 0.2, color: '#5b6068' }, 0.035)
  }
  const second = 0.42 + lift(state, 0.3, 0.5, 0.8) * 0.6
  stage.polygon([[0.98, 0.7], [0.58, 0.7], [0.98, 1.08]], { height: second, color: steel }, 0.03)
  stage.rect(0.34, 0.54, 1.28, 0.62, { height: second, dome: 0.05, color: steel }, 0.2)
  for (let i = 0; i < 3; i++) {
    const jump = Math.max(0, Math.sin(state.time * 4.6 - i * 0.8))
    stage.disc(0.03 + i * 0.31, 0.54, 0.1, { height: second + 0.16 + jump * 0.24, dome: 0.12, color: ceramic, glow: 0.12 + jump * 0.65 })
  }
}

/** Human resources: people, one at a time. */
function people(stage: Stage, state: EmblemState): void {
  const chosen = (Math.floor(state.time * 1.1) * 5) % 9
  for (let i = 0; i < 9; i++) {
    const x = -0.66 + (i % 3) * 0.66
    const y = -0.66 + Math.floor(i / 3) * 0.66
    const isChosen = i === chosen
    const height = (isChosen ? 0.66 : 0.44) + lift(state, x, y, 0.42)
    const paint = { height, color: isChosen ? ceramic : steel, glow: isChosen ? 0.4 : 0 }
    stage.rect(x, y, 0.56, 0.58, { height: 0.14, color: '#4d525a' }, 0.1)
    stage.polygon([[x - 0.215, y + 0.24], [x - 0.215, y + 0.03], [x + 0.215, y + 0.03], [x + 0.215, y + 0.24]], { ...paint, height: height - 0.1 }, 0.105)
    stage.disc(x, y - 0.09, 0.125, { height: 0.14, color: pin })
    stage.disc(x, y - 0.1, 0.108, { ...paint, dome: 0.16 })
  }
}

export const EMBLEMS: Record<Emblem, (stage: Stage, state: EmblemState) => void> = { play, calendar, card, bars, chat, people }
