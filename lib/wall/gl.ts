/** The few pieces of WebGL 2 that the wall needs. */
export type Gl = WebGL2RenderingContext

type Value = number | readonly number[] | Float32Array | WebGLTexture

/** Covers the target with a single triangle, built from its index. */
const FULL_SCREEN = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`

/** A pair of shaders. Its uniforms are set by name, and each texture always uses the same unit. */
export class Program {
  private readonly uniforms = new Map<string, { at: WebGLUniformLocation; type: number; unit: number }>()

  constructor(
    private readonly gl: Gl,
    private readonly handle: WebGLProgram,
  ) {
    let units = 0
    for (let i = 0; i < gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS); i++) {
      const info = gl.getActiveUniform(handle, i)
      const at = info && gl.getUniformLocation(handle, info.name)
      if (!info || !at) continue
      const unit = info.type === gl.SAMPLER_2D ? units++ : 0
      this.uniforms.set(info.name.replace('[0]', ''), { at, type: info.type, unit })
    }
  }

  use(values: Record<string, Value>): void {
    const { gl } = this
    gl.useProgram(this.handle)
    for (const [name, value] of Object.entries(values)) {
      const uniform = this.uniforms.get(name)
      // The driver removes the ones that a shader does not need.
      if (!uniform) continue
      const { at, type, unit } = uniform
      const list = typeof value === 'number' ? [value] : (value as Float32List)
      if (type === gl.FLOAT) gl.uniform1fv(at, list)
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, list)
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, list)
      else if (type === gl.FLOAT_VEC4) gl.uniform4fv(at, list)
      else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(at, false, list)
      else if (type === gl.INT) gl.uniform1iv(at, list)
      else if (type === gl.INT_VEC2) gl.uniform2iv(at, list)
      else if (type === gl.SAMPLER_2D) {
        gl.uniform1i(at, unit)
        gl.activeTexture(gl.TEXTURE0 + unit)
        gl.bindTexture(gl.TEXTURE_2D, value as WebGLTexture)
      }
    }
  }

  dispose(): void {
    this.gl.deleteProgram(this.handle)
  }
}

export interface Shaders {
  /** Without it the pass covers its whole target. */
  vertex?: string
  fragment: string
}

function compile(gl: Gl, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Could not create a shader')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  return shader
}

/** Builds every program at once, and lets the page work while the driver compiles them. */
export async function buildPrograms<Name extends string>(
  gl: Gl,
  sources: Record<Name, Shaders>,
): Promise<Record<Name, Program>> {
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  const names = Object.keys(sources) as Name[]
  const builds = names.map((name) => {
    const { vertex = FULL_SCREEN, fragment } = sources[name]
    const program = gl.createProgram()
    const shaders = [compile(gl, gl.VERTEX_SHADER, vertex), compile(gl, gl.FRAGMENT_SHADER, fragment)]
    for (const shader of shaders) gl.attachShader(program, shader)
    gl.linkProgram(program)
    return { name, program, shaders }
  })
  const isBusy = () => builds.some(({ program }) => !gl.getProgramParameter(program, parallel!.COMPLETION_STATUS_KHR))
  while (parallel && !gl.isContextLost() && isBusy()) await new Promise((resolve) => setTimeout(resolve, 8))

  const ready = builds.map(({ name, program, shaders }) => {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const logs = shaders.map((shader) => gl.getShaderInfoLog(shader))
      throw new Error(`Shader "${name}": ${[gl.getProgramInfoLog(program), ...logs].filter(Boolean).join('\n')}`)
    }
    for (const shader of shaders) gl.deleteShader(shader)
    return [name, new Program(gl, program)] as const
  })
  return Object.fromEntries(ready) as Record<Name, Program>
}

interface TextureOptions {
  /** Sized format, like gl.RGBA8. */
  format: number
  /** Blends neighbours when it is read. Pins read exact texels, so they do not need it. */
  isSmooth?: boolean
  levels?: number
}

export function createTexture(gl: Gl, width: number, height: number, options: TextureOptions): WebGLTexture {
  const { format, isSmooth = false, levels = 1 } = options
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texStorage2D(gl.TEXTURE_2D, levels, format, width, height)
  const filter = isSmooth ? gl.LINEAR : gl.NEAREST
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : filter)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return texture
}

/** One or more textures that a pass can draw on. */
export class Target {
  readonly textures: WebGLTexture[]
  private readonly frame: WebGLFramebuffer

  constructor(
    private readonly gl: Gl,
    readonly width: number,
    readonly height: number,
    textures: TextureOptions[],
  ) {
    this.textures = textures.map((options) => createTexture(gl, width, height, options))
    this.frame = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame)
    const points = this.textures.map((texture, i) => {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0)
      return gl.COLOR_ATTACHMENT0 + i
    })
    gl.drawBuffers(points)
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error('The device cannot draw on these textures')
    }
    gl.clear(gl.COLOR_BUFFER_BIT)
  }

  /** The next pass draws here. */
  bind(kind: number = this.gl.FRAMEBUFFER): void {
    this.gl.bindFramebuffer(kind, this.frame)
    this.gl.viewport(0, 0, this.width, this.height)
  }

  dispose(): void {
    this.gl.deleteFramebuffer(this.frame)
    for (const texture of this.textures) this.gl.deleteTexture(texture)
  }
}

/** Two equal targets that take turns: a pass reads the last result while it writes the next one. */
export class Swap {
  private targets: [Target, Target]

  constructor(gl: Gl, width: number, height: number, textures: TextureOptions[]) {
    this.targets = [new Target(gl, width, height, textures), new Target(gl, width, height, textures)]
  }

  /** The last result. */
  get textures(): WebGLTexture[] {
    return this.targets[0].textures
  }

  /** Draws the next result with the values that `prepare` sets, reading the last one. */
  draw(gl: Gl, prepare: (last: WebGLTexture[]) => void): void {
    this.targets[1].bind()
    prepare(this.textures)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    this.targets.reverse()
  }

  dispose(): void {
    for (const target of this.targets) target.dispose()
  }
}
