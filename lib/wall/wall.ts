import { Camera, rangeFor, type Lens } from './camera'
import { Field } from './field'
import { Finish } from './finish'
import { buildPrograms, type Gl, type Program } from './gl'
import { Journey } from './journey'
import { buildLayout } from './layout'
import { Lights } from './lights'
import { LEVELS, Pace } from './pace'
import { Pins } from './pins'
import { createScene } from './scenes'
import { ClipScene } from './scenes/clip'
import { SHADERS } from './shaders'
import { Stage } from './stage'
import { Tags } from './tags'
import type { Pose, Scene, WallOptions } from './types'

/** Narrow screens show a slice of the wall, so they can afford smaller pins. */
const NARROW_DETAIL = 1.4
const MAX_PIXELS = 3_200_000
/** Frames that a still wall needs to show a change: the picture, its light and the shadows of that light. */
const STILL_FRAMES = 4
/** A hand moves less than a pointer, so its tilt counts more for the camera, and even more for the sun. */
const HAND = { camera: 1.25, sun: 2 }
const POSE_KEYS = ['tilt', 'turn', 'pan', 'distance', 'x', 'y'] as const

type Programs = Record<keyof typeof SHADERS, Program>

export class Wall {
  private readonly camera = new Camera()
  private readonly lights = new Lights()
  private readonly scenes = new Map<string, Scene>()
  private readonly journey = new Journey(this.scenes)
  private readonly pins: Pins
  private readonly finish: Finish
  private readonly tags: Tags
  private readonly pose: Pose = { tilt: 0.9, turn: 0.5, pan: 0, distance: 1.25, x: 0, y: 0 }
  private readonly wanted: Pose = { ...this.pose }

  private stage!: Stage
  private field: Field | null = null
  private readonly isPhone = window.matchMedia('(hover: none)').matches
  /** Phones start with a bit less, and get the rest when they prove that they can. */
  private readonly pace = new Pace(this.isPhone ? 1 : 0)
  /** Seconds since the scene painted for the last time. */
  private unpainted = 0
  private stillFrames = 0
  private current = ''
  private sceneAge = 0
  private frame = 0
  private before = 0
  private time = 0

  /** Pointer from -1 to 1, or null when it is away. */
  private pointer: [number, number] | null = null
  /** How the hand tilts the phone, or null where nobody does. */
  private lean: [number, number] | null = null
  private aim: [number, number] = [0, 0]
  /** Point of the wall under the pointer. */
  private touch: [number, number] | null = null
  private lamp = { x: 0, y: 0, power: 0 }

  private constructor(
    private readonly gl: Gl,
    private readonly programs: Programs,
    private readonly options: WallOptions,
  ) {
    this.pins = new Pins(gl, programs.pins)
    this.finish = new Finish(gl, programs)
    this.tags = new Tags(options.tags)
    for (const spec of options.specs) this.scenes.set(spec.id, createScene(spec, options.isCalm, () => this.wake()))
  }

  /** Fails when the device cannot draw the wall. */
  static async create(options: WallOptions): Promise<Wall> {
    const gl = options.canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: 'high-performance',
      // Without a graphics card each frame takes a second. The page is better without the wall.
      failIfMajorPerformanceCaveat: true,
    })
    if (!gl) throw new Error('No WebGL 2')
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) {
      throw new Error('The device cannot draw on precise textures')
    }
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    const wall = new Wall(gl, await buildPrograms(gl, SHADERS), options)
    // The textures take a while on a phone, and the page can answer to a finger before them.
    await new Promise((resolve) => setTimeout(resolve))
    wall.resize()
    return wall
  }

  get scene(): Scene | undefined {
    return this.scenes.get(this.current)
  }

  start(): void {
    if (this.frame) return
    this.stillFrames = 0
    this.pace.restart()
    this.before = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  }

  stop(): void {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  /** A still wall only draws when something changes. */
  wake(): void {
    if (this.options.isCalm && !document.hidden) {
      this.start()
      this.stillFrames = 0
    }
  }

  resize(): void {
    const { canvas } = this.options
    const { clientWidth: width, clientHeight: height } = canvas
    const isWide = width / height > 0.95
    const { rows: visible, ratio } = LEVELS[this.pace.level]
    const rows = Math.round(visible * (isWide ? 1 : NARROW_DETAIL))
    const layout = buildLayout(width, height, rows)
    if (!this.field || this.field.layout.cols !== layout.cols || this.field.layout.rows !== layout.rows) {
      const previous = this.field
      this.stage = new Stage(layout)
      this.field = new Field(this.gl, this.programs, layout, this.options.isCalm)
      // The same picture with more or fewer pins. A phone that turns on its side starts again.
      if (previous && previous.layout.isWide === isWide) this.field.adopt(previous)
      else this.current = ''
      previous?.dispose()
    }
    const sharpness = Math.min(window.devicePixelRatio, ratio, Math.sqrt(MAX_PIXELS / (width * height)))
    canvas.width = Math.round(width * sharpness)
    canvas.height = Math.round(height * sharpness)
    this.finish.resize(canvas.width, canvas.height, isWide)
    this.journey.measure()
    this.wake()
  }

  measure(): void {
    this.journey.measure()
  }

  /** Pointer in client pixels. */
  move(x: number, y: number): void {
    const { clientWidth, clientHeight } = this.options.canvas
    this.pointer = [(x / clientWidth) * 2 - 1, 1 - (y / clientHeight) * 2]
  }

  /** Tilt of the phone from its resting position, from -1 to 1. */
  tilt(x: number, y: number): void {
    this.lean = [x * HAND.camera, y * HAND.camera]
  }

  release(): void {
    this.pointer = null
    this.touch = null
  }

  /** Hits the wall under a screen point. */
  strike(x: number, y: number, force = 1): void {
    this.wake()
    this.move(x, y)
    const point = this.findTouch()
    if (!point || !this.field) return
    const { cx, cy, unit } = this.field.layout
    this.field.push(cx + point[0], cy - point[1], 6, -420 * force)
    this.field.ring(cx + point[0], cy - point[1], force)
    this.scene?.hit?.(point[0] / unit, -point[1] / unit)
  }

  playClip(id: string): void {
    this.wake()
    for (const scene of this.scenes.values()) if (scene instanceof ClipScene) scene.play(id)
    if (!this.field) return
    const { cx, cy } = this.field.layout
    this.field.reveal(cx, cy)
    this.field.push(cx, cy, 9, -90)
  }

  dispose(): void {
    this.stop()
    for (const scene of this.scenes.values()) scene.dispose?.()
    this.tags.dispose()
    this.pins.dispose()
    this.finish.dispose()
    this.field?.dispose()
    for (const program of Object.values(this.programs)) program.dispose()
  }

  private readonly tick = (now: number): void => {
    this.frame = requestAnimationFrame(this.tick)
    // The first frame can be stamped earlier than the start.
    const elapsed = Math.max(0, (now - this.before) / 1000)
    const delta = Math.min(0.05, elapsed)
    this.before = now
    this.time += delta
    this.sceneAge += delta
    this.draw(delta)
    if (this.options.isCalm) {
      if (++this.stillFrames >= STILL_FRAMES) this.stop()
    } else if (this.pace.measure(elapsed * 1000)) {
      this.resize()
    } else if (this.pace.isHopeless) {
      this.options.onTooSlow()
    }
  }

  private draw(delta: number): void {
    const { field, stage, camera, lights, options } = this
    if (!field) return
    const time = options.isCalm ? 0 : this.time
    this.follow(field)
    this.moveCamera(field, delta)
    this.moveTouch(field, delta)
    field.firmness = this.scene?.firmness ?? 1
    this.unpainted += delta
    // Sending a picture is what costs the most on a phone. Half of them are enough: the springs fill the gaps.
    if (!this.isPhone || !this.sceneAge || this.unpainted > 0.026) {
      this.scene?.draw(stage, field, time, this.unpainted)
      this.unpainted = 0
    }
    lights.move(this.scene?.mood, Boolean(this.scene?.isLight), options.isCalm ? 1 : 1 - Math.exp(-delta * 3.5))

    const { cx, cy, density } = field.layout
    const { x, y, power } = this.lamp
    const height = 26 * density
    field.update(stage, { sun: lights.sunInCells, lamp: [cx + x, cy - y, height, power > 0.01 ? 1 : 0] }, time, delta)
    this.finish.begin(lights.background)
    this.pins.draw(field, camera, lights.read({ x, y, height, power, reach: 95 * density }))
    this.finish.end({ time, bloom: lights.bloom, shade: lights.shade })
    this.placeTags(field)
  }

  private follow(field: Field): void {
    const id = this.journey.read(this.wanted)
    if (!id || id === this.current) return
    this.scene?.leave?.()
    const isFirst = !this.current
    this.current = id
    this.sceneAge = 0
    this.pace.restart()
    const { cx, cy, cols, rows } = field.layout
    const [col, row] = isFirst || !this.touch ? [cx, cy] : [cx + this.touch[0], cy - this.touch[1]]
    field.reveal(Math.min(cols, col), Math.min(rows, row))
    field.setContour(null)
    this.stage.handOver()
    this.scene?.enter?.()
    this.options.onTone(Boolean(this.scene?.isLight))
  }

  private moveCamera({ layout }: Field, delta: number): void {
    const { isCalm } = this.options
    const { pose, wanted, pointer } = this
    const ease = isCalm ? 1 : 1 - Math.exp(-delta * 3.4)
    for (const key of POSE_KEYS) pose[key] += (wanted[key] - pose[key]) * ease

    // Without a pointer the camera sways by itself, so the wall never looks like a flat picture.
    const idle: [number, number] = [Math.sin(this.time * 0.42) * 0.5, Math.cos(this.time * 0.33) * 0.4]
    const [aimX, aimY] = isCalm ? [0, 0] : (this.lean ?? pointer ?? idle)
    const follow = 1 - Math.exp(-delta * 2.5)
    this.aim = [this.aim[0] + (aimX - this.aim[0]) * follow, this.aim[1] + (aimY - this.aim[1]) * follow]
    const lens: Lens = {
      aspect: this.options.canvas.clientWidth / this.options.canvas.clientHeight,
      right: layout.isWide ? 0.18 : 0,
      up: layout.isWide ? 0.015 : 0.2,
      range: rangeFor(layout.visible) * pose.distance * (layout.isWide ? 1 : 1.14),
    }
    const [x, y] = this.aim
    const reach = this.lean ? HAND.sun : 1
    this.lights.aim(x * reach, y * reach)
    this.camera.place(
      { ...pose, tilt: pose.tilt - y * 0.08, turn: pose.turn + x * 0.035, pan: pose.pan + x * 0.12 },
      layout.unit,
      lens,
    )
  }

  private findTouch(): [number, number] | null {
    if (!this.pointer || !this.field) return null
    return this.camera.cast(this.pointer[0], this.pointer[1], 4 * this.field.layout.density)
  }

  /** The cursor sinks the pins it passes over and carries a lamp. */
  private moveTouch(field: Field, delta: number): void {
    const { cx, cy, unit, density } = field.layout
    const last = this.touch
    this.touch = this.findTouch()
    const [x, y] = this.touch ?? [9 * unit, 9 * unit]
    this.options.onHover(Boolean(this.scene?.hover?.(x / unit, -y / unit)))
    this.lamp.power += ((this.touch ? 1 : 0) - this.lamp.power) * (1 - Math.exp(-delta * 6))
    if (!this.touch) return
    Object.assign(this.lamp, { x, y })
    const distance = last ? Math.hypot(x - last[0], y - last[1]) / density : 0
    field.push(cx + x, cy - y, 6.5, -Math.min(90, 260 * delta + distance * 7))
  }

  private placeTags({ layout }: Field): void {
    const opacity = this.options.isCalm ? 1 : Math.max(0, Math.min(1, (this.sceneAge - 0.5) * 2.5))
    this.tags.update(this.scene?.tags?.() ?? [], this.camera, layout, opacity)
  }
}
