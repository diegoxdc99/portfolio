import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Euler,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PMREMGenerator,
  PointLight,
  Quaternion,
  Raycaster,
  Scene as World,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Field } from './field'
import { Finish } from './finish'
import { Journey } from './journey'
import { WALL } from './palette'
import { Pins } from './pins'
import { createScene } from './scenes'
import { ChargeScene } from './scenes/charge'
import { ClipScene } from './scenes/clip'
import { Stage, type Layout } from './stage'
import { Tags } from './tags'
import type { Mood, Pose, Scene, WallOptions } from './types'

const FOV = 26
/** Pins from top to bottom of the screen when the camera looks straight. */
const VISIBLE_ROWS = { strong: 148, light: 112 }
/** Narrow screens show a slice of the wall, so they can afford smaller pins. */
const NARROW_DETAIL = 1.4
const MAX_PIXELS = 2_800_000
const RIPPLE_LIFE = 2.2
const DARK_MOOD: Mood = { sun: 3.1, sky: 0.5, rim: 1.5, rimColor: '#8fb4ff' }
const LIGHT_MOOD: Mood = { sun: 2.6, sky: 1.8, rim: 1.2, rimColor: '#8fb4ff' }

interface Ripple {
  col: number
  row: number
  age: number
  glow: number
}

export class Wall {
  private readonly renderer: WebGLRenderer
  private readonly world = new World()
  private readonly camera = new PerspectiveCamera(FOV, 1, 10, 1200)
  private readonly finish: Finish
  private readonly tags: Tags
  private readonly journey = new Journey()
  private readonly scenes = new Map<string, Scene>()
  private readonly sun = new DirectionalLight('#fff1de', 0)
  private readonly rim = new DirectionalLight('#8fb4ff', 0)
  private readonly sky = new HemisphereLight('#cfdcff', '#1b1a18', 0)
  private readonly lamp = new PointLight('#ffd9a8', 0, 90, 1.4)
  private readonly rimColor = new Color()
  private readonly raycaster = new Raycaster()
  private readonly pointer = new Vector2(9, 9)
  private readonly aim = new Vector2()
  private readonly touch = new Vector3()
  private readonly pose: Pose = { tilt: 0.9, turn: 0.5, pan: 0, distance: 1.25, x: 0, y: 0 }
  private readonly wanted: Pose = { ...this.pose }
  private readonly shade = new Color(WALL.background)
  private readonly shades = [new Color(WALL.background), new Color(WALL.backgroundLight)]

  private quality: keyof typeof VISIBLE_ROWS = navigator.hardwareConcurrency >= 8 ? 'strong' : 'light'
  private visible = 0
  /** Narrow screens need some air around the picture. */
  private zoomOut = 1
  private stage!: Stage
  private field!: Field
  private pins: Pins | null = null
  private ripples: Ripple[] = []
  private current = ''
  private sceneAge = 0
  private tone = 0
  private isTouching = false
  private readonly lastTouch = new Vector2()
  private ratio = 1
  private slowness = 0
  private frame = 0
  private before = 0
  private time = 0

  constructor(private readonly options: WallOptions) {
    const { canvas, specs, isCalm } = options
    this.renderer = new WebGLRenderer({ canvas, powerPreference: 'high-performance' })
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    this.finish = new Finish(this.renderer, this.world, this.camera)
    this.tags = new Tags(options.tags)
    for (const spec of specs) this.scenes.set(spec.id, createScene(spec, isCalm))
    this.world.background = this.shade
    this.buildLights()
    this.resize()
  }

  get scene(): Scene | undefined {
    return this.scenes.get(this.current)
  }

  start(): void {
    if (this.frame) return
    this.before = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  }

  stop(): void {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  resize(): void {
    const width = window.innerWidth
    const height = window.innerHeight
    const isWide = width / height > 0.95
    this.ratio = Math.min(window.devicePixelRatio, 2, Math.sqrt(MAX_PIXELS / (width * height)))
    this.visible = Math.round(VISIBLE_ROWS[this.quality] * (isWide ? 1 : NARROW_DETAIL))
    this.buildWall(width / height, isWide)
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(width, height, false)
    this.finish.resize(width, height, this.ratio, isWide)
    this.zoomOut = isWide ? 1 : 1.14
    this.camera.aspect = width / height
    // The picture sits beside the text on wide screens and above it on narrow ones.
    const [shiftX, shiftY] = isWide ? [-0.18, 0.015] : [0, 0.2]
    this.camera.setViewOffset(width, height, shiftX * width, shiftY * height, width, height)
    this.journey.measure()
  }

  measure(): void {
    this.journey.measure()
  }

  /** Pointer in client pixels. */
  move(x: number, y: number): void {
    this.pointer.set((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2)
  }

  release(): void {
    this.isTouching = false
    this.pointer.set(9, 9)
  }

  /** Hits the wall under a screen point. */
  strike(x: number, y: number, force = 1): void {
    this.move(x, y)
    if (!this.findTouch()) return
    const { cx, cy, unit } = this.stage.layout
    const [col, row] = [cx + this.touch.x, cy - this.touch.y]
    if (!this.options.isCalm) {
      this.ripples.push({ col, row, age: 0, glow: force })
      this.field.push(col, row, 6, -420 * force)
    }
    this.scene?.hit?.(this.touch.x / unit, -this.touch.y / unit)
  }

  /** Charges the purchase. Returns false when it was already charged. */
  pay(x: number, y: number): boolean {
    const scene = [...this.scenes.values()].find((item) => item instanceof ChargeScene)
    const isFirst = scene?.pay() ?? false
    this.strike(x, y, isFirst ? 1.6 : 0.6)
    return isFirst
  }

  resetCharge(): void {
    for (const scene of this.scenes.values()) if (scene instanceof ChargeScene) scene.reset()
  }

  playClip(id: string): void {
    for (const scene of this.scenes.values()) if (scene instanceof ClipScene) scene.play(id)
    const { cx, cy } = this.stage.layout
    this.field.reveal(cx, cy)
    if (!this.options.isCalm) this.field.push(cx, cy, 9, -90)
  }

  dispose(): void {
    this.stop()
    for (const scene of this.scenes.values()) scene.dispose?.()
    this.tags.dispose()
    this.pins?.dispose()
    this.finish.dispose()
    this.world.environment?.dispose()
    this.sun.shadow.dispose()
    this.renderer.dispose()
  }

  private buildLights(): void {
    const generator = new PMREMGenerator(this.renderer)
    this.world.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture
    this.world.environmentIntensity = 0.22
    generator.dispose()

    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.normalBias = 0.25
    this.sun.shadow.radius = 2.5
    this.world.add(this.sun, this.sun.target, this.rim, this.sky, this.lamp)
  }

  private buildWall(aspect: number, isWide: boolean): void {
    const { visible } = this
    const across = visible * aspect
    // Extra pins around the screen for when the camera tilts.
    const cols = Math.round(across * (isWide ? 1.42 : 1.9))
    const rows = Math.round(visible * (isWide ? 1.55 : 1.4))
    if (this.pins && this.stage.layout.cols === cols && this.stage.layout.rows === rows) return

    const unit = isWide ? visible * 0.42 : Math.min(across * 0.46, visible * 0.27)
    const layout: Layout = { cols, rows, cx: Math.round(cols * (isWide ? 0.62 : 0.5)), cy: Math.round(rows * (isWide ? 0.52 : 0.4)), unit }
    if (this.pins) {
      this.world.remove(this.pins.mesh)
      this.pins.dispose()
    }
    this.stage = new Stage(layout)
    this.field = new Field(cols, rows, this.options.isCalm)
    this.pins = new Pins(layout, this.field, this.shade)
    this.world.add(this.pins.mesh)
    this.current = ''

    const reach = Math.max(cols, rows) * 0.62
    Object.assign(this.sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 700 })
    this.sun.shadow.camera.updateProjectionMatrix()
    this.sun.position.set(-180, 165, 125)
    this.rim.position.set(220, 30, 62)
  }

  private readonly tick = (now: number): void => {
    this.frame = requestAnimationFrame(this.tick)
    // The first frame can be stamped earlier than the start.
    const elapsed = Math.max(0, (now - this.before) / 1000)
    const delta = Math.min(0.05, elapsed)
    this.before = now
    this.time += delta
    this.sceneAge += delta
    this.adapt(elapsed)
    this.follow()
    this.moveCamera(delta)
    this.moveTouch(delta)
    this.paint(delta)
    this.pins?.update(this.options.isCalm ? 0 : this.time)
    this.finish.render(this.time, this.shade, 0.42 * (1 - this.tone * 0.75))
    this.placeTags()
  }

  /** Lowers the number of pins, then the resolution, when the device cannot keep up. */
  private adapt(elapsed: number): void {
    if (elapsed > 0.2 || this.time < 2) return
    this.slowness = Math.max(0, this.slowness + (elapsed > 0.024 ? 1 : -1.5))
    if (this.slowness < 70) return
    this.slowness = 0
    if (this.quality !== 'light') {
      this.quality = 'light'
      this.resize()
      return
    }
    if (this.ratio <= 0.6) return
    this.ratio = Math.max(0.6, this.ratio * 0.8)
    this.renderer.setPixelRatio(this.ratio)
    this.finish.resize(window.innerWidth, window.innerHeight, this.ratio, window.innerWidth / window.innerHeight > 0.95)
  }

  private follow(): void {
    const id = this.journey.read((key) => this.scenes.get(key)?.pose, this.wanted)
    if (!id || id === this.current) return
    this.scene?.leave?.()
    const isFirst = !this.current
    this.current = id
    this.sceneAge = 0
    const { cx, cy, cols, rows } = this.stage.layout
    const from = isFirst || !this.isTouching ? [cx, cy] : [cx + this.touch.x, cy - this.touch.y]
    this.field.reveal(Math.min(cols, from[0]), Math.min(rows, from[1]))
    this.scene?.enter?.()
    this.options.onTone(Boolean(this.scene?.isLight))
  }

  private moveCamera(delta: number): void {
    const { isCalm } = this.options
    const { pose, wanted, camera } = this
    const ease = isCalm ? 1 : 1 - Math.exp(-delta * 3.4)
    for (const key of ['tilt', 'turn', 'pan', 'distance', 'x', 'y'] as const) pose[key] += (wanted[key] - pose[key]) * ease

    const isAway = Math.abs(this.pointer.x) > 1 || isCalm
    this.aim.lerp(isAway ? new Vector2() : this.pointer, 1 - Math.exp(-delta * 2.5))
    const { unit } = this.stage.layout
    const range = (this.visible / 2 / Math.tan(((FOV / 2) * Math.PI) / 180)) * pose.distance * this.zoomOut
    const turn = new Quaternion().setFromEuler(new Euler(0, 0, pose.turn + this.aim.x * 0.035))
    const tilt = new Quaternion().setFromEuler(new Euler(pose.tilt - this.aim.y * 0.08, pose.pan + this.aim.x * 0.12, 0))
    camera.quaternion.copy(turn.multiply(tilt))
    camera.position.set(0, 0, range).applyQuaternion(camera.quaternion)
    camera.position.x += pose.x * unit
    camera.position.y -= pose.y * unit
    camera.updateMatrixWorld()
  }

  private findTouch(): boolean {
    if (Math.abs(this.pointer.x) > 1) return false
    this.raycaster.setFromCamera(this.pointer, this.camera)
    return this.raycaster.ray.intersectPlane(new Plane(new Vector3(0, 0, 1), -4), this.touch) !== null
  }

  /** The cursor sinks the pins it passes over and carries a lamp. */
  private moveTouch(delta: number): void {
    const wasTouching = this.isTouching
    this.isTouching = this.findTouch()
    const { unit } = this.stage.layout
    const isPressable = this.scene?.hover?.(...(this.isTouching ? [this.touch.x / unit, -this.touch.y / unit] : [9, 9]) as [number, number])
    this.options.onHover(Boolean(isPressable))
    const brightness = this.isTouching ? 150 * (1 - this.tone) : 0
    this.lamp.intensity += (brightness - this.lamp.intensity) * (1 - Math.exp(-delta * 6))
    if (!this.isTouching) return
    this.lamp.position.set(this.touch.x, this.touch.y, 24)

    const distance = wasTouching ? Math.hypot(this.touch.x - this.lastTouch.x, this.touch.y - this.lastTouch.y) : 0
    this.lastTouch.set(this.touch.x, this.touch.y)
    if (this.options.isCalm) return
    const { cx, cy } = this.stage.layout
    const force = Math.min(90, 260 * delta + distance * 7)
    this.field.push(cx + this.touch.x, cy - this.touch.y, 6.5, -force)
  }

  private paint(delta: number): void {
    this.scene?.draw(this.stage, this.options.isCalm ? 0 : this.time, delta)
    this.ripples = this.ripples.filter((ripple) => {
      ripple.age += delta
      const left = 1 - ripple.age / RIPPLE_LIFE
      if (left <= 0) return false
      this.stage.ring(ripple.col, ripple.row, 2 + ripple.age * 58, 2.4, Math.min(1, ripple.glow) * left ** 2 * 0.85)
      return true
    })
    this.field.update(this.stage, delta)

    const wanted = this.scene?.isLight ? 1 : 0
    this.tone += (wanted - this.tone) * (1 - Math.exp(-delta * 3.5))
    this.shade.lerpColors(this.shades[0], this.shades[1], this.tone)
    const mood = this.scene?.mood ?? (this.scene?.isLight ? LIGHT_MOOD : DARK_MOOD)
    const ease = 1 - Math.exp(-delta * 3.5)
    this.sun.intensity += (mood.sun - this.sun.intensity) * ease
    this.sky.intensity += (mood.sky - this.sky.intensity) * ease
    this.rim.intensity += (mood.rim - this.rim.intensity) * ease
    this.rim.color.lerp(this.rimColor.set(mood.rimColor), ease)
  }

  private placeTags(): void {
    const opacity = this.options.isCalm ? 1 : Math.max(0, Math.min(1, (this.sceneAge - 0.5) * 2.5))
    const { unit } = this.stage.layout
    this.tags.update(this.scene?.tags?.() ?? [], this.camera, unit, window.innerWidth, window.innerHeight, opacity)
  }
}
