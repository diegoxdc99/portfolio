import type { Emblem } from '@/types'
import { WALL } from '../palette'
import type { Stage } from '../stage'

export interface EmblemState {
  time: number
  isOn: boolean
  over: { x: number; y: number } | null
}

const STEEL = '#7d838b'

/** How much a piece rises when the pointer is close. */
function lift({ over }: EmblemState, x: number, y: number, reach = 0.34): number {
  if (!over) return 0
  return 0.3 * Math.max(0, 1 - Math.hypot(over.x - x, over.y - y) / reach)
}

function base(stage: Stage, width: number, height: number, y = 0): void {
  stage.clear(WALL.pin, 0.02)
  stage.rect(0, y, width, height, { height: 0.34, color: STEEL })
  stage.rect(0, y, width - 0.12, height - 0.12, { height: 0.12, color: WALL.pinDeep })
}

/** Streaming: a screen that plays. */
function play(stage: Stage, state: EmblemState): void {
  base(stage, 2.1, 1.44)
  const height = 0.78 + lift(state, 0, -0.1, 0.6)
  if (state.isOn) {
    stage.polygon([[-0.24, -0.44], [0.36, -0.1], [-0.24, 0.24]], { height, color: WALL.ceramic })
  } else {
    for (const x of [-0.17, 0.17]) stage.rect(x, -0.1, 0.2, 0.66, { height, color: WALL.ceramic })
  }
  const progress = 1.66 * ((state.time * 0.09 + 0.3) % 1)
  stage.rect(0, 0.46, 1.66, 0.07, { height: 0.26, color: STEEL })
  stage.rect(-0.83 + progress / 2, 0.46, progress, 0.07, { height: 0.4, color: WALL.ceramic, glow: 0.7 })
  stage.disc(-0.83 + progress, 0.46, 0.07, { height: 0.62, color: WALL.ceramic, glow: 0.8 })
}

/** Subscriptions: the month goes by and the billing day lights up. */
function calendar(stage: Stage, state: EmblemState): void {
  base(stage, 1.94, 1.9)
  stage.rect(0, -0.74, 1.7, 0.2, { height: 0.5, color: WALL.ceramic })
  const today = (state.time * 7) % 48
  for (let day = 0; day < 35; day++) {
    const x = -0.72 + (day % 7) * 0.24
    const y = -0.44 + Math.floor(day / 7) * 0.28
    const isPast = day <= today
    const isBilling = day === 17
    stage.rect(x, y, 0.18, 0.21, {
      height: (isPast ? 0.42 : 0.2) + (isPast && isBilling ? 0.36 : 0) + lift(state, x, y),
      color: isPast ? WALL.ceramic : STEEL,
      glow: isPast && isBilling ? 0.75 : Math.max(0, 0.6 - Math.abs(today - day) * 0.4),
    })
  }
}

/** Digital wallet on top, vehicles below. */
function card(stage: Stage, state: EmblemState): void {
  stage.clear(WALL.pin, 0.02)
  stage.rect(0, -0.32, 1.9, 1.16, { height: 0.42, color: STEEL })
  stage.rect(0, -0.68, 1.9, 0.18, { height: 0.3, color: WALL.pinDeep })
  stage.rect(-0.66, -0.36, 0.3, 0.22, { height: 0.6 + lift(state, -0.66, -0.36), color: WALL.ceramic })
  for (let i = 0; i < 16; i++) {
    const x = -0.78 + i * 0.09 + Math.floor(i / 4) * 0.07
    const wave = Math.max(0, Math.sin(state.time * 2.4 - i * 0.42))
    stage.rect(x, -0.02, 0.06, 0.12, {
      height: 0.52 + wave * 0.14 + lift(state, x, -0.02),
      color: WALL.ceramic,
      glow: wave ** 4 * 0.7,
    })
  }
  stage.rect(0, 0.94, 2.1, 0.04, { height: 0.14, color: STEEL })
  const x = ((state.time * 0.3 + 1) % 2.3) - 1.15
  // The car rises from the wall at one end of the road and sinks at the other.
  const out = Math.min(1, (1.15 - Math.abs(x)) / 0.25)
  const up = lift(state, x, 0.7, 0.5)
  stage.polygon(
    [[x - 0.4, 0.84], [x - 0.4, 0.68], [x - 0.24, 0.65], [x - 0.13, 0.5], [x + 0.13, 0.5], [x + 0.25, 0.65], [x + 0.42, 0.7], [x + 0.42, 0.84]],
    { height: (0.55 + up) * out, color: WALL.ceramic },
  )
  for (const wheel of [-0.22, 0.24]) stage.disc(x + wheel, 0.84, 0.085, { height: (0.72 + up) * out, color: WALL.pinDeep })
  stage.rect(x + 0.4, 0.73, 0.04, 0.05, { height: (0.6 + up) * out, color: WALL.ceramic, glow: 0.9 * out })
}

/** Business analytics: figures that change. */
function bars(stage: Stage, state: EmblemState): void {
  base(stage, 2.1, 1.9)
  const values = Array.from({ length: 8 }, (_, i) => {
    return 0.62 + 0.24 * Math.sin(state.time * 0.9 + i * 1.7) + 0.2 * Math.sin(state.time * 0.53 + i * 0.8)
  })
  const highest = values.indexOf(Math.max(...values))
  values.forEach((value, i) => {
    const x = -0.8 + i * 0.229
    const size = value * 1.42
    const paint = { height: 0.3 + value * 0.4 + lift(state, x, state.over?.y ?? 9, 0.2), color: WALL.ceramic }
    stage.rect(x, 0.78 - size / 2, 0.16, size, paint)
    if (i === highest) stage.rect(x, 0.78 - size + 0.05, 0.16, 0.1, { ...paint, glow: 0.8 })
  })
}

/** Virtual assistants: one side writes, the other answers. */
function chat(stage: Stage, state: EmblemState): void {
  stage.clear(WALL.pin, 0.02)
  const first = 0.46 + lift(state, -0.25, -0.45, 0.8) * 0.6
  stage.rect(-0.25, -0.48, 1.44, 0.72, { height: first, color: WALL.ceramic })
  stage.polygon([[-0.82, -0.16], [-0.42, -0.16], [-0.82, 0.12]], { height: first, color: WALL.ceramic })
  for (const [y, width] of [[-0.64, 1.1], [-0.48, 1.1], [-0.32, 0.66]]) {
    stage.rect(-0.8 + width / 2, y, width, 0.07, { height: first - 0.24, color: WALL.pinDeep })
  }
  const second = 0.46 + lift(state, 0.3, 0.5, 0.8) * 0.6
  stage.rect(0.34, 0.5, 1.26, 0.58, { height: second, color: STEEL })
  stage.polygon([[0.88, 0.76], [0.5, 0.76], [0.88, 1]], { height: second, color: STEEL })
  for (let i = 0; i < 3; i++) {
    const jump = Math.max(0, Math.sin(state.time * 4.6 - i * 0.8))
    stage.disc(0.04 + i * 0.3, 0.5, 0.1, { height: second + 0.12 + jump * 0.24, color: WALL.ceramic, glow: 0.15 + jump * 0.65 })
  }
}

/** Human resources: people, one at a time. */
function people(stage: Stage, state: EmblemState): void {
  base(stage, 2.06, 2)
  const chosen = Math.floor(state.time * 1.1) * 5 % 9
  for (let i = 0; i < 9; i++) {
    const x = -0.6 + (i % 3) * 0.6
    const y = -0.6 + Math.floor(i / 3) * 0.6
    const isChosen = i === chosen
    const paint = {
      height: (isChosen ? 0.62 : 0.4) + lift(state, x, y, 0.42),
      color: isChosen ? WALL.ceramic : STEEL,
      glow: isChosen ? 0.35 : 0,
    }
    stage.disc(x, y - 0.1, 0.1, paint)
    stage.polygon([[x - 0.19, y + 0.2], [x - 0.15, y + 0.07], [x - 0.07, y + 0.03], [x + 0.07, y + 0.03], [x + 0.15, y + 0.07], [x + 0.19, y + 0.2]], paint)
  }
}

export const EMBLEMS: Record<Emblem, (stage: Stage, state: EmblemState) => void> = { play, calendar, card, bars, chat, people }
