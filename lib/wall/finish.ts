import { Target, type Gl, type Program } from './gl'

const LEVELS = 5

export interface Look {
  time: number
  bloom: number
  /** Color behind the text, as seen on screen. */
  shade: readonly number[]
}

/** The canvas of the page: smooth edges, light that bleeds, film tones and the shade behind the text. */
export class Finish {
  private readonly canvasFrame: WebGLFramebuffer
  private readonly color: WebGLRenderbuffer
  private readonly depth: WebGLRenderbuffer
  /** The finished picture before the lens, and smaller copies of its bright parts. */
  private image: Target | null = null
  private down: Target[] = []
  private up: Target[] = []
  private text: [number, number, number] = [0, 0, 0]

  constructor(
    private readonly gl: Gl,
    private readonly programs: Record<'shrink' | 'grow' | 'tone', Program>,
  ) {
    this.canvasFrame = gl.createFramebuffer()
    this.color = gl.createRenderbuffer()
    this.depth = gl.createRenderbuffer()
  }

  resize(width: number, height: number, isWide: boolean): void {
    const { gl } = this
    this.disposeTargets()
    const format = gl.RGBA16F
    const samples = Math.min(4, ...gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES).slice(0, 1))
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.canvasFrame)
    const buffers = [
      [this.color, format, gl.COLOR_ATTACHMENT0],
      [this.depth, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
    ] as const
    for (const [buffer, kind, point] of buffers) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer)
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, kind, width, height)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, point, gl.RENDERBUFFER, buffer)
    }
    const smooth = [{ format, isSmooth: true }]
    this.image = new Target(gl, width, height, smooth)
    for (let i = 1; i <= LEVELS; i++) {
      const [w, h] = [Math.max(2, width >> i), Math.max(2, height >> i)]
      this.down.push(new Target(gl, w, h, smooth))
      if (i < LEVELS) this.up.push(new Target(gl, w, h, smooth))
    }
    this.text = isWide ? [0.6, 1.15, 0.92] : [9, 0.66, 0.95]
  }

  /** The pins are drawn after this. */
  begin(background: readonly number[]): void {
    const { gl, image } = this
    if (!image) return
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.canvasFrame)
    gl.viewport(0, 0, image.width, image.height)
    gl.clearColor(background[0], background[1], background[2], 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
  }

  end({ time, bloom, shade }: Look): void {
    const { gl, image } = this
    if (!image) return
    const { width, height } = image
    gl.disable(gl.DEPTH_TEST)
    image.bind(gl.DRAW_FRAMEBUFFER)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.canvasFrame)
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT])

    let source = image
    this.down.forEach((target, i) => {
      target.bind()
      this.programs.shrink.use({
        uImage: source.textures[0],
        uTexel: [1 / source.width, 1 / source.height],
        uFloor: i ? 0 : 0.95,
      })
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      source = target
    })
    for (let i = this.up.length - 1; i >= 0; i--) {
      const target = this.up[i]
      target.bind()
      this.programs.grow.use({
        uImage: source.textures[0],
        uBase: this.down[i].textures[0],
        uSize: [target.width, target.height],
        uTexel: [1 / source.width, 1 / source.height],
      })
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      source = target
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, width, height)
    this.programs.tone.use({
      uImage: image.textures[0],
      uGlow: source.textures[0],
      uSize: [width, height],
      uBloom: bloom / LEVELS,
      uShade: shade,
      uText: this.text,
      uTime: time % 10,
    })
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  dispose(): void {
    this.disposeTargets()
    this.gl.deleteFramebuffer(this.canvasFrame)
    this.gl.deleteRenderbuffer(this.color)
    this.gl.deleteRenderbuffer(this.depth)
  }

  private disposeTargets(): void {
    for (const target of [this.image, ...this.down, ...this.up]) target?.dispose()
    this.image = null
    this.down = []
    this.up = []
  }
}
