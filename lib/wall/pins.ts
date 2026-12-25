import {
  BufferAttribute,
  Color,
  DataTexture,
  FloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshDepthMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
  RGBAFormat,
  Vector2,
  type WebGLProgramParametersWithUniforms,
} from 'three'
import type { Field } from './field'
import { WALL } from './palette'
import type { Layout } from './stage'

const BEVEL = 0.12
const HALF = 0.47

/** A square pin without a back: sides, bevel and top. Base vertices carry z = -1. */
function buildGeometry({ cols, rows }: Layout): InstancedBufferGeometry {
  const positions: number[] = []
  const normals: number[] = []
  const quad = (points: number[][], normal: number[]) => {
    for (const index of [0, 1, 2, 0, 2, 3]) {
      positions.push(...points[index])
      normals.push(...normal)
    }
  }
  const outer = [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]]
  const inset = (HALF - BEVEL) / HALF
  const slope = Math.SQRT1_2
  const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]]
  directions.forEach(([nx, ny], side) => {
    const [ax, ay] = outer[side]
    const [bx, by] = outer[(side + 1) % 4]
    quad([[ax, ay, -1], [bx, by, -1], [bx, by, -BEVEL], [ax, ay, -BEVEL]], [nx, ny, 0])
    quad(
      [[ax, ay, -BEVEL], [bx, by, -BEVEL], [bx * inset, by * inset, 0], [ax * inset, ay * inset, 0]],
      [nx * slope, ny * slope, slope],
    )
  })
  quad(outer.map(([x, y]) => [x * inset, y * inset, 0]), [0, 0, 1])

  const cells = new Float32Array(cols * rows * 2)
  for (let i = 0; i < cols * rows; i++) {
    cells[i * 2] = i % cols
    cells[i * 2 + 1] = Math.floor(i / cols)
  }
  const geometry = new InstancedBufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
  geometry.setAttribute('cell', new InstancedBufferAttribute(cells, 2))
  geometry.instanceCount = cols * rows
  return geometry
}

const VERTEX_HEAD = /* glsl */ `
  attribute vec2 cell;
  uniform highp sampler2D uState;
  uniform sampler2D uPaint;
  uniform vec2 uGrid;
  uniform vec2 uCenter;
  uniform float uTime;
  varying vec3 vPaint;
  varying vec3 vLight;
  varying vec4 vAo;

  float heightAt(vec2 at) {
    vec2 c = clamp(at, vec2(0.0), uGrid - 1.0);
    float swell = sin(c.x * 0.055 + uTime * 0.5) * sin(c.y * 0.07 - uTime * 0.37);
    return texelFetch(uState, ivec2(c), 0).r + swell * 0.55;
  }
  float grain(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
`

const VERTEX_MOVE = /* glsl */ `
  float pinHeight = heightAt(cell);
  bool isBase = position.z < -0.5;
  vec3 transformed = vec3(
    position.x + cell.x - uCenter.x,
    position.y + uCenter.y - cell.y,
    isBase ? -7.0 : position.z + pinHeight
  );
`

const VERTEX_SHADE = /* glsl */ `
  vec4 pinState = texelFetch(uState, ivec2(cell), 0);
  vPaint = pow(texelFetch(uPaint, ivec2(cell), 0).rgb, vec3(2.2)) * (0.86 + grain(cell) * 0.28);
  float higher = 0.0;
  for (int i = 1; i <= 3; i += 2) {
    float s = float(i);
    higher += max(0.0, heightAt(cell + vec2(s, 0.0)) - pinHeight);
    higher += max(0.0, heightAt(cell - vec2(s, 0.0)) - pinHeight);
    higher += max(0.0, heightAt(cell + vec2(0.0, s)) - pinHeight);
    higher += max(0.0, heightAt(cell - vec2(0.0, s)) - pinHeight);
  }
  // Sides darken below the pin next to them, tops darken next to taller pins.
  float beside = heightAt(cell + vec2(normal.x, -normal.y) * step(0.1, length(normal.xy)));
  vAo = vec4(1.0 / (1.0 + higher * 0.075), beside, transformed.z, step(0.5, normal.z));
  vec2 rim = min(cell, uGrid - 1.0 - cell) / (uGrid * 0.16);
  vLight = vec3(pinState.g, pinState.b, 1.0 - smoothstep(0.0, 1.0, min(rim.x, rim.y)));
`

const FRAGMENT_HEAD = /* glsl */ `
  uniform vec3 uSignal;
  uniform vec3 uBackground;
  varying vec3 vPaint;
  varying vec3 vLight;
  varying vec4 vAo;
`

const FRAGMENT_AO = /* glsl */ `
  float buried = exp(-max(0.0, vAo.y - vAo.z) * 1.1);
  float occlusion = vAo.x * mix(buried, 1.0, vAo.w);
  reflectedLight.indirectDiffuse *= occlusion;
  reflectedLight.indirectSpecular *= occlusion;
  reflectedLight.directDiffuse *= mix(1.0, occlusion, 0.6);
  reflectedLight.directSpecular *= mix(1.0, occlusion, 0.6);
  totalEmissiveRadiance += (uSignal * vLight.x * 2.2 + vPaint * vLight.y) * mix(occlusion, 1.0, 0.25);
`

export class Pins {
  readonly mesh: Mesh
  private readonly state: DataTexture
  private readonly paint: DataTexture
  private readonly time = { value: 0 }
  private readonly material: MeshStandardMaterial
  private readonly depth: MeshDepthMaterial

  constructor(layout: Layout, field: Field, background: Color) {
    const { cols, rows, cx, cy } = layout
    this.state = new DataTexture(field.state, cols, rows, RGBAFormat, FloatType)
    this.paint = new DataTexture(field.rgba, cols, rows, RGBAFormat)
    const uniforms = {
      uState: { value: this.state },
      uPaint: { value: this.paint },
      uGrid: { value: new Vector2(cols, rows) },
      uCenter: { value: new Vector2(cx, cy) },
      uTime: this.time,
      uSignal: { value: new Color(WALL.signal) },
      uBackground: { value: background },
    }
    this.material = new MeshStandardMaterial({ roughness: 0.46, metalness: 0.12 })
    this.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
        .replace('#include <begin_vertex>', VERTEX_MOVE + VERTEX_SHADE)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`)
        .replace('#include <color_fragment>', 'diffuseColor.rgb = vPaint;')
        .replace('#include <aomap_fragment>', FRAGMENT_AO)
        .replace(
          '#include <opaque_fragment>',
          '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uBackground, vLight.z);',
        )
    }
    this.depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking })
    this.depth.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
        .replace('#include <begin_vertex>', VERTEX_MOVE)
    }
    this.mesh = new Mesh(buildGeometry(layout), this.material)
    this.mesh.customDepthMaterial = this.depth
    this.mesh.frustumCulled = false
    this.mesh.castShadow = true
    this.mesh.receiveShadow = true
  }

  update(time: number): void {
    this.time.value = time
    this.state.needsUpdate = true
    this.paint.needsUpdate = true
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    this.material.dispose()
    this.depth.dispose()
    this.state.dispose()
    this.paint.dispose()
  }
}
