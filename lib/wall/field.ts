import { createTexture, Swap, type Gl, type Program } from './gl'
import type { Layout } from './layout'
import { MAX_PUSHES, MAX_RINGS } from './shaders/common'
import type { Stage } from './stage'

const STEP = 1 / 180
const MAX_STEPS = 9
/** How fast a new picture spreads over the wall, in cells per second. */
const FRONT_SPEED = 250

/** Lights whose shadows are worked out per pin. Directions and places in cells: right, down, out. */
export interface FieldLights {
  sun: readonly number[]
  /** Cell, height and whether it is on. */
  lamp: readonly number[]
}

/** Physics of the wall. Everything about each pin lives in textures, one texel per pin. */
export class Field {
  private readonly shape: WebGLTexture
  private readonly color: WebGLTexture
  private readonly contour: WebGLTexture
  private readonly media: WebGLTexture
  /** Color and wanted height of each pin. */
  private readonly surface: Swap
  /** Height and speed of each pin. */
  private readonly state: Swap
  /** Light and slope of each pin, with smaller blurred copies. */
  private readonly shine: Swap
  private origin: [number, number] = [0, 0]
  private front = 0
  private spare = 0
  private pushes: number[][] = []
  private rings: { col: number; row: number; age: number; force: number }[] = []
  private wave = 0
  /** How fast pins follow a picture that moves, 1 is soft. */
  firmness = 1

  constructor(
    private readonly gl: Gl,
    private readonly programs: Record<'settle' | 'simulate' | 'shine' | 'copy', Program>,
    readonly layout: Layout,
    /** Without motion every pin jumps to its place. */
    private readonly isCalm: boolean,
  ) {
    const { cols, rows } = layout
    // Full precision where the device can draw on it, half where it cannot.
    const precise = gl.getExtension('EXT_color_buffer_float') ? gl.RGBA32F : gl.RGBA16F
    this.shape = createTexture(gl, cols, rows, { format: gl.RGBA8 })
    this.color = createTexture(gl, cols, rows, { format: gl.RGBA8 })
    this.contour = createTexture(gl, cols, rows, { format: gl.R32F })
    this.surface = new Swap(gl, cols, rows, [{ format: gl.RGBA8 }, { format: gl.RGBA16F }])
    this.state = new Swap(gl, cols, rows, [{ format: precise }])
    const blurred = { format: gl.RGBA8, isSmooth: true, levels: Math.floor(Math.log2(Math.max(cols, rows))) + 1 }
    this.shine = new Swap(gl, cols, rows, [blurred, blurred])
    this.media = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, this.media)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }

  /** What the pins need to be drawn. */
  get textures(): Record<'uState' | 'uInk' | 'uLight' | 'uForm', WebGLTexture> {
    const [light, form] = this.shine.textures
    return { uState: this.state.textures[0], uInk: this.surface.textures[0], uLight: light, uForm: form }
  }

  /** Continues from a wall with another number of pins, so the change is not seen. */
  adopt(previous: Field): void {
    const uScale = [previous.layout.cols / this.layout.cols, previous.layout.rows / this.layout.rows]
    for (const name of ['surface', 'state', 'shine'] as const) {
      const [uFirst, uSecond = uFirst] = previous[name].textures
      this[name].draw(this.gl, () => this.programs.copy.use({ uFirst, uSecond, uScale }))
    }
    this.front = 1e6
  }

  /** The next picture replaces the current one from this cell outwards. */
  reveal(col: number, row: number): void {
    this.origin = [col, row]
    this.front = 0
  }

  push(col: number, row: number, radius: number, force: number): void {
    const { density } = this.layout
    if (!this.isCalm && this.pushes.length < MAX_PUSHES) this.pushes.push([col, row, radius * density, force * density])
  }

  /** A ring of light that leaves this cell. */
  ring(col: number, row: number, force: number): void {
    if (this.isCalm) return
    this.rings.push({ col, row, age: 0, force: Math.min(1, force) })
    this.rings = this.rings.slice(-MAX_RINGS)
  }

  /** Distance from each pin to the outline that sends waves over the wall. */
  setContour(distance: Float32Array | null, wave = 0): void {
    const { gl } = this
    this.wave = distance ? wave : 0
    if (!distance) return
    gl.bindTexture(gl.TEXTURE_2D, this.contour)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.layout.cols, this.layout.rows, gl.RED, gl.FLOAT, distance)
  }

  setMedia(source: HTMLVideoElement | HTMLImageElement): void {
    const { gl } = this
    gl.bindTexture(gl.TEXTURE_2D, this.media)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  }

  update(stage: Stage, lights: FieldLights, time: number, delta: number): void {
    const { gl, layout, isCalm } = this
    if (stage.takeChanges()) {
      for (const [texture, { canvas }] of [[this.shape, stage.shape], [this.color, stage.color]] as const) {
        gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
      }
    }
    const before = this.front
    this.front = isCalm ? 1e6 : this.front + delta * FRONT_SPEED * layout.density
    const { frame, crop } = stage.media
    this.surface.draw(gl, ([uInk, uAim]) =>
      this.programs.settle.use({
        uInk,
        uAim,
        uShape: this.shape,
        uColor: this.color,
        uContour: this.contour,
        uMedia: this.media,
        uFrame: frame,
        uCrop: crop,
        uWave: this.wave,
        uOrigin: this.origin,
        uFront: [before, this.front],
        uEase: isCalm ? [1, 1] : [1 - Math.exp(-delta * 26), 1 - Math.exp(-delta * 14)],
        uDepth: layout.depth,
        uDensity: layout.density,
        uTime: time,
      }),
    )
    this.move(delta)
    this.light(lights, delta)
  }

  dispose(): void {
    for (const texture of [this.shape, this.color, this.contour, this.media]) this.gl.deleteTexture(texture)
    this.surface.dispose()
    this.state.dispose()
    this.shine.dispose()
  }

  private move(delta: number): void {
    const { gl, layout, isCalm } = this
    this.spare = Math.min(this.spare + delta, STEP * MAX_STEPS)
    const steps = isCalm ? 1 : Math.floor(this.spare / STEP)
    this.spare -= isCalm ? this.spare : steps * STEP
    for (let step = 0; step < steps; step++) {
      this.state.draw(gl, ([uState]) =>
        this.programs.simulate.use({
          uState,
          uAim: this.surface.textures[1],
          uGrid: [layout.cols, layout.rows],
          uStep: isCalm ? 0 : STEP,
          uDensity: layout.density,
          uFirm: this.firmness,
          uKick: step ? 0 : 26 * layout.density,
          uPushCount: this.pushes.length,
          ...(this.pushes.length ? { uPushes: this.pushes.flat() } : {}),
        }),
      )
      this.pushes = []
    }
  }

  private light({ sun, lamp }: FieldLights, delta: number): void {
    const { gl, layout } = this
    this.rings = this.rings.filter((ring) => (ring.age += delta) < 2.2)
    const rings = this.rings.map(({ col, row, age, force }) => [
      col,
      row,
      (2 + age * 58) * layout.density,
      force * (1 - age / 2.2) ** 2 * 0.85,
    ])
    this.shine.draw(gl, ([uAmber, uPast]) =>
      this.programs.shine.use({
        uAmber,
        uPast,
        uState: this.state.textures[0],
        uAim: this.surface.textures[1],
        uGrid: [layout.cols, layout.rows],
        uSun: sun,
        uLamp: lamp,
        uDepth: layout.depth,
        uDensity: layout.density,
        uRingCount: rings.length,
        ...(rings.length ? { uRings: rings.flat() } : {}),
      }),
    )
    gl.activeTexture(gl.TEXTURE0)
    for (const texture of this.shine.textures) {
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.generateMipmap(gl.TEXTURE_2D)
    }
  }
}
