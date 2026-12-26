import type { Field } from './field'
import type { Job } from './scenes/career'
import type { Stage } from './stage'

/** Where the camera stands. Angles in radians. */
export interface Pose {
  /** 0 looks straight at the wall, larger values turn it into a landscape. */
  tilt: number
  turn: number
  /** Walks around the wall sideways. */
  pan: number
  /** 1 fits the picture on screen. */
  distance: number
  /** Moves the point the camera looks at, in picture units. */
  x: number
  y: number
}

/** Strength of the lights. The rim comes from the right, almost level with the wall. */
export interface Mood {
  sun: number
  sky: number
  rim: number
  rimColor: string
  /** Light that follows the pointer. */
  lamp: number
  /** How much the light follows the shape of the relief, from 0 to 1. */
  form: number
}

export interface Tag {
  id: string
  text: string
  /** Picture coordinates, and height from 0 to 1. */
  x: number
  y: number
  height: number
  align?: 'center' | 'end' | 'start'
}

export interface Scene {
  readonly pose: Pose
  readonly mood?: Partial<Mood>
  /** Light scenes switch the page to dark text. */
  readonly isLight?: boolean
  /** Scenes with fast motion need pins that follow it closely. 1 is soft. */
  readonly firmness?: number
  draw(stage: Stage, field: Field, time: number, delta: number): void
  tags?(): Tag[]
  /** Someone hit the wall at this point, in picture units. */
  hit?(x: number, y: number): void
  /** The pointer is over this point, or away. Returns true when there is something to press. */
  hover?(x: number, y: number): boolean
  /** Position between the sections that share this scene: 1.5 is halfway from the second to the third. */
  scrub?(step: number): void
  enter?(): void
  leave?(): void
  dispose?(): void
}

export interface Bar {
  name: string
  /** Position on the timeline, from 0 (first job) to 1 (today). */
  from: number
  to: number
  /** The same stretch without the pauses between jobs. */
  spans: { from: number; to: number }[]
  time: string
  isCurrent: boolean
}

/** Everything the wall can draw, by scene id. */
export type SceneSpec =
  | { id: string; kind: 'portrait'; src: string; depthSrc: string }
  | { id: string; kind: 'career'; jobs: Job[] }
  | { id: string; kind: 'clip'; clip: string }
  | { id: string; kind: 'doses' }
  | { id: string; kind: 'bars'; bars: Bar[]; ends: [string, string] }
  | { id: string; kind: 'ok' }

export interface WallOptions {
  canvas: HTMLCanvasElement
  tags: HTMLElement
  specs: SceneSpec[]
  isCalm: boolean
  onHover: (isPressable: boolean) => void
  /** The device cannot animate the wall. It can still draw it once per section. */
  onTooSlow: () => void
  onTone: (isLight: boolean) => void
}
