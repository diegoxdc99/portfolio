import { Color, HalfFloatType, Vector2, Vector3, WebGLRenderTarget, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

const FinishShader = {
  uniforms: {
    tDiffuse: { value: null },
    uShade: { value: new Color() },
    /** Side where the text sits: x from the left, y from the bottom,, z strength. */
    uText: { value: new Vector3() },
    uTime: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec3 uShade;
    uniform vec3 uText;
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec3 color = texture2D(tDiffuse, vUv).rgb;
      float left = 1.0 - smoothstep(uText.x * 0.3, uText.x, vUv.x);
      float low = 1.0 - smoothstep(uText.y * 0.55, uText.y, vUv.y);
      float top = smoothstep(0.86, 1.0, vUv.y) * 0.75;
      color = mix(color, uShade, max(left * low * uText.z, top));
      float noise = fract(sin(dot(vUv + fract(uTime), vec2(12.9898, 78.233))) * 43758.5453);
      gl_FragColor = vec4(color + (noise - 0.5) * 0.022, 1.0);
    }
  `,
}

/** Light bleeding, tone mapping, grain and the shade behind the text. */
export class Finish {
  private readonly composer: EffectComposer
  private readonly bloom: UnrealBloomPass
  private readonly last = new ShaderPass(FinishShader)

  constructor(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 })
    this.composer = new EffectComposer(renderer, target)
    this.bloom = new UnrealBloomPass(new Vector2(1, 1), 0.42, 0.65, 1)
    this.composer.addPass(new RenderPass(scene, camera))
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())
    this.composer.addPass(this.last)
  }

  resize(width: number, height: number, ratio: number, isWide: boolean): void {
    this.composer.setPixelRatio(ratio)
    this.composer.setSize(width, height)
    // Half resolution is enough for something this blurry.
    this.bloom.setSize((width * ratio) / 2, (height * ratio) / 2)
    this.last.uniforms.uText.value.set(isWide ? 0.6 : 9, isWide ? 1.15 : 0.66, isWide ? 0.92 : 0.95)
  }

  render(time: number, shade: Color, bloom: number): void {
    // The last pass works on display colors, after tone mapping.
    ;(this.last.uniforms.uShade.value as Color).copy(shade).convertLinearToSRGB()
    this.last.uniforms.uTime.value = time % 10
    this.bloom.strength = bloom
    this.composer.render()
  }

  dispose(): void {
    this.bloom.dispose()
    this.last.dispose()
    this.composer.dispose()
  }
}
