import type { Stage } from './stage'

/** Height of a fully raised pin, in cells. */
export const MAX_HEIGHT = 18
const STEP = 1 / 120
const MAX_STEPS = 4
const SPRING = 95
const SPRING_DAMPING = 12
const WAVE_SPEED = 3000
const WAVE_RETURN = 16
const WAVE_DAMPING = 2.1
/** How fast a new picture spreads over the wall, in cells per second. */
const FRONT_SPEED = 250

/**
 * Physics of the wall. Each pin has a spring that takes it to the height the
 * current scene asks for, plus a ripple shared with its neighbours.
 */
export class Field {
  /** Height, glow and self-light of each pin, ready for the GPU. */
  readonly state: Float32Array
  readonly rgba: Uint8ClampedArray

  private readonly goal: Float32Array
  private readonly shape: Float32Array
  private readonly speed: Float32Array
  private readonly ripple: Float32Array
  private readonly rippleSpeed: Float32Array
  private readonly rgb: Float32Array
  private readonly order: Float32Array
  private readonly stiffness: Float32Array
  private front = Infinity
  private spare = 0

  constructor(
    readonly cols: number,
    readonly rows: number,
    /** Without motion every pin jumps to its place. */
    private readonly isCalm: boolean,
  ) {
    const size = cols * rows
    this.state = new Float32Array(size * 4)
    this.rgba = new Uint8ClampedArray(size * 4).fill(255)
    this.goal = new Float32Array(size * 3)
    this.shape = new Float32Array(size)
    this.speed = new Float32Array(size)
    this.ripple = new Float32Array(size)
    this.rippleSpeed = new Float32Array(size)
    this.rgb = new Float32Array(size * 3).fill(30)
    this.order = new Float32Array(size)
    this.stiffness = new Float32Array(size).map(() => SPRING * (0.75 + Math.random() * 0.5))
  }

  /** The next picture replaces the current one from this cell outwards. */
  reveal(x: number, y: number): void {
    this.front = this.isCalm ? Infinity : 0
    for (let row = 0, i = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++, i++) {
        this.order[i] = Math.hypot(col - x, row - y) + Math.random() * 26
      }
    }
  }

  push(x: number, y: number, radius: number, force: number): void {
    const reach = Math.ceil(radius * 2)
    const left = Math.max(1, Math.floor(x - reach))
    const right = Math.min(this.cols - 2, Math.ceil(x + reach))
    const top = Math.max(1, Math.floor(y - reach))
    const bottom = Math.min(this.rows - 2, Math.ceil(y + reach))
    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) {
        const distance = ((col - x) ** 2 + (row - y) ** 2) / (radius * radius)
        this.rippleSpeed[row * this.cols + col] += force * Math.exp(-distance * 1.6)
      }
    }
  }

  update(stage: Stage, delta: number): void {
    this.readStage(stage, delta)
    if (this.isCalm) {
      for (let i = 0; i < this.shape.length; i++) this.shape[i] = this.goal[i * 3]
      this.write(1)
      return
    }
    this.spare = Math.min(this.spare + delta, STEP * MAX_STEPS)
    while (this.spare >= STEP) {
      this.moveRipple()
      this.moveShape()
      this.spare -= STEP
    }
    this.write(delta)
  }

  private readStage(stage: Stage, delta: number): void {
    const { data, color } = stage.read()
    const before = this.front
    this.front += delta * FRONT_SPEED
    const ease = this.isCalm ? 1 : 1 - Math.exp(-delta * 26)
    for (let i = 0, p = 0, g = 0; i < this.shape.length; i++, p += 4, g += 3) {
      if (this.order[i] > this.front) continue
      // The edge of the new picture kicks the pins it touches.
      if (this.order[i] > before) this.speed[i] += 26
      this.goal[g] = (data[p] / 255) * MAX_HEIGHT
      this.goal[g + 1] = data[p + 1] / 255
      this.goal[g + 2] = data[p + 2] / 255
      this.rgb[g] += (color[p] - this.rgb[g]) * ease
      this.rgb[g + 1] += (color[p + 1] - this.rgb[g + 1]) * ease
      this.rgb[g + 2] += (color[p + 2] - this.rgb[g + 2]) * ease
    }
  }

  private moveRipple(): void {
    const { cols, rows, ripple, rippleSpeed } = this
    for (let row = 1; row < rows - 1; row++) {
      for (let i = row * cols + 1, end = i + cols - 2; i < end; i++) {
        const around = ripple[i - 1] + ripple[i + 1] + ripple[i - cols] + ripple[i + cols] - 4 * ripple[i]
        rippleSpeed[i] += (WAVE_SPEED * around - WAVE_RETURN * ripple[i] - WAVE_DAMPING * rippleSpeed[i]) * STEP
      }
    }
    for (let i = 0; i < ripple.length; i++) ripple[i] += rippleSpeed[i] * STEP
  }

  private moveShape(): void {
    const { shape, speed, goal, stiffness } = this
    for (let i = 0; i < shape.length; i++) {
      speed[i] += ((goal[i * 3] - shape[i]) * stiffness[i] - speed[i] * SPRING_DAMPING) * STEP
      shape[i] += speed[i] * STEP
    }
  }

  private write(delta: number): void {
    const { state, rgba, rgb, goal } = this
    const ease = 1 - Math.exp(-delta * 14)
    for (let i = 0, p = 0, g = 0; i < this.shape.length; i++, p += 4, g += 3) {
      const ripple = this.ripple[i]
      state[p] = this.shape[i] + ripple
      state[p + 1] += (goal[g + 1] - state[p + 1]) * ease
      state[p + 2] += (goal[g + 2] - state[p + 2]) * ease
      rgba[p] = rgb[g]
      rgba[p + 1] = rgb[g + 1]
      rgba[p + 2] = rgb[g + 2]
    }
  }
}
