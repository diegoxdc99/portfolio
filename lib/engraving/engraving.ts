import { carveRelief } from './relief'
import { FRAGMENT, VERTEX } from './shaders'

const UNIFORMS = [
  'uSize', 'uPhoto', 'uPointer', 'uTilt', 'uTime', 'uRise', 'uDepart', 'uSpacing', 'uPixel', 'uSegments', 'uClear', 'uFloor',
] as const
type Uniform = (typeof UNIFORMS)[number]

const RISE_SECONDS = 2.2
const MAX_RATIO = 2

/** Moves a value towards its target at the same speed on any screen. */
const ease = (from: number, to: number, speed: number, delta: number) => to + (from - to) * Math.exp(-speed * delta)

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Could not create a shader')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader error')
  return shader
}

/** A portrait engraved with one set of lines, like the ones on banknotes. */
export class Engraving {
  private readonly gl: WebGL2RenderingContext
  private readonly at: Record<Uniform, WebGLUniformLocation | null>
  private readonly pointer = { x: 0, y: 0, strength: 0, isOver: false }
  private readonly tilt = { x: 0, y: 0 }
  private target = { x: 0, y: 0 }
  private lines = 0
  private segments = 0
  private frame = 0
  private last = 0
  private time = 0

  constructor(
    private readonly canvas: HTMLCanvasElement,
    photo: HTMLImageElement,
    depth: HTMLImageElement,
    private readonly isCalm: boolean,
  ) {
    const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' })
    if (!gl) throw new Error('No WebGL 2')
    this.gl = gl
    const program = gl.createProgram()
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX))
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'Link error')
    gl.useProgram(program)
    this.at = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) as typeof this.at

    const { data, size } = carveRelief(photo, depth)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR)
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    this.resize()
  }

  resize(): void {
    const { gl, canvas, at } = this
    const [width, height] = [canvas.clientWidth, canvas.clientHeight]
    if (!width || !height) return
    const ratio = Math.min(window.devicePixelRatio, MAX_RATIO)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    gl.viewport(0, 0, canvas.width, canvas.height)

    const isWide = width >= 1024 || width > height
    const side = isWide ? Math.min(height * 1.22, width * 0.72) : Math.min(width * 1.32, height * 0.72)
    const left = isWide ? width * 0.71 - side * 0.52 : width * 0.52 - side * 0.52
    // The head clears the menu, and on tall screens the body still reaches the bottom.
    const top = isWide ? Math.max(84 - side * 0.075, height - side * 0.985) : height * 0.03
    // Sharp screens can hold finer lines, which small faces need.
    const spacing = Math.max(ratio > 1.5 ? 2.2 : 3.2, Math.min(4.3, side / 245))
    this.segments = Math.ceil(width / 3.5)
    this.lines = Math.ceil(height / spacing) + 26

    gl.uniform2f(at.uSize, width, height)
    gl.uniform3f(at.uPhoto, left, top, side)
    gl.uniform1f(at.uSpacing, spacing)
    gl.uniform1f(at.uPixel, 1 / ratio)
    gl.uniform1i(at.uSegments, this.segments)
    gl.uniform2f(at.uClear, isWide ? width * 0.3 : -2, isWide ? width * 0.56 : -1)
    gl.uniform1f(at.uFloor, isWide ? height * 2 : top + side * 0.86)
    if (!this.frame) this.draw()
  }

  /** Coordinates of the window. */
  move(x: number, y: number): void {
    const box = this.canvas.getBoundingClientRect()
    if (!this.pointer.isOver) Object.assign(this.pointer, { x: x - box.left, y: y - box.top })
    this.pointer.isOver = true
    this.target = { x: x - box.left, y: y - box.top }
  }

  release(): void {
    this.pointer.isOver = false
  }

  start(): void {
    if (this.isCalm) return this.draw()
    if (this.frame) return
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  }

  stop(): void {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  private readonly tick = (now: number) => {
    // The first timestamp may be older than the start.
    const delta = Math.min(0.05, Math.max(0, (now - this.last) / 1000))
    this.last = now
    this.time += delta
    const { pointer, target, tilt, canvas } = this
    pointer.x = ease(pointer.x, target.x, 9, delta)
    pointer.y = ease(pointer.y, target.y, 9, delta)
    pointer.strength = ease(pointer.strength, pointer.isOver ? 1 : 0, 4, delta)
    // Without a pointer the portrait turns slowly by itself.
    const turnX = pointer.isOver ? (target.x / canvas.clientWidth) * 2 - 1 : Math.sin(this.time * 0.45) * 0.55
    const turnY = pointer.isOver ? (target.y / canvas.clientHeight) * 2 - 1 : Math.cos(this.time * 0.36) * 0.3
    tilt.x = ease(tilt.x, turnX, 3.5, delta)
    tilt.y = ease(tilt.y, turnY, 3.5, delta)
    this.draw()
    this.frame = requestAnimationFrame(this.tick)
  }

  private draw(): void {
    const { gl, at, pointer, tilt, isCalm, canvas } = this
    const progress = isCalm ? 1 : Math.min(1, this.time / RISE_SECONDS)
    const depart = isCalm ? 0 : Math.min(1, Math.max(0, window.scrollY / Math.max(1, canvas.clientHeight)))
    gl.uniform3f(at.uPointer, pointer.x, pointer.y, pointer.strength)
    gl.uniform2f(at.uTilt, tilt.x, tilt.y)
    gl.uniform1f(at.uTime, this.time)
    gl.uniform1f(at.uRise, 1 - (1 - progress) ** 3)
    gl.uniform1f(at.uDepart, depart)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (this.segments + 1) * 2, this.lines)
  }
}
