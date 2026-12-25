import { distanceInside, findBackground } from '@/lib/silhouette'
import { loadImage } from '../media'
import { WALL } from '../palette'
import type { Layout, Stage } from '../stage'
import type { Mood, Pose, Scene } from '../types'

/** Part of the photo that fills the picture, as fractions of its size. */
const CROP = { x: 0.225, y: 0.07, size: 0.68 }
/** Head and folded arms, in picture units: closer to the viewer than the rest. */
const BUMPS = [
  { x: -0.13, y: -0.3, rx: 0.36, ry: 0.55, lift: 0.34 },
  { x: -0.17, y: -0.24, rx: 0.1, ry: 0.16, lift: 0.16 },
  { x: 0.02, y: 1.12, rx: 0.85, ry: 0.36, lift: 0.26 },
]

const BACKLIGHT = '#c4cbd3'

const readColor = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))

/** One smooth wave, ready to be read thousands of times per frame. */
const WAVES = Uint8Array.from({ length: 256 }, (_, i) => 62 * (0.5 + 0.5 * Math.sin((i / 256) * Math.PI * 2)) ** 3)

/** The photo as relief. Depth is estimated from the outline, a few bumps and the light. */
export class PortraitScene implements Scene {
  readonly pose: Pose = { tilt: 0.1, turn: 0.05, pan: -0.42, distance: 0.94, x: 0, y: 0.02 }
  readonly mood: Mood = { sun: 2.7, sky: 0.28, rim: 1.8, rimColor: '#ff9a3c' }
  private image: HTMLImageElement | null = null
  private layout: Layout | null = null
  private shape: ImageData | null = null
  private color: ImageData | null = null
  /** Distance from the person to each pin of the background. */
  private outside: Float32Array | null = null

  constructor(src: string) {
    void loadImage(src).then((image) => (this.image = image), () => {})
  }

  draw(stage: Stage, time: number): void {
    if (this.image && this.layout !== stage.layout) this.carve(stage, this.image)
    if (!this.shape || !this.color || !this.outside) return stage.clear(WALL.pin, 0.03)
    this.spreadWaves(this.shape.data, this.outside, stage.layout.unit, time)
    stage.shape.putImageData(this.shape, 0, 0)
    stage.color.putImageData(this.color, 0, 0)
  }

  /** Rings leave the outline and cross the whole wall. */
  private spreadWaves(data: Uint8ClampedArray, outside: Float32Array, unit: number, time: number): void {
    const scale = WAVES.length / (unit * 0.3)
    const shift = WAVES.length * 1e3 - time * WAVES.length * 0.22
    for (let i = 0; i < outside.length; i++) {
      const distance = outside[i]
      if (!distance) continue
      // Flat next to the person, so the outline stays clean.
      const strength = (1 - Math.exp(-distance / (unit * 0.16))) / (1 + distance / unit)
      data[i * 4] = 6 + WAVES[Math.floor(distance * scale + shift) % WAVES.length] * strength
    }
  }

  private carve(stage: Stage, image: HTMLImageElement): void {
    const { cols, rows, cx, cy, unit } = stage.layout
    this.layout = stage.layout
    stage.clear(WALL.pin, 0.03)
    const scale = (unit * 2) / (CROP.size * image.width)
    const left = cx - unit - CROP.x * image.width * scale
    const top = cy - unit - CROP.y * image.height * scale
    stage.color.imageSmoothingQuality = 'high'
    stage.color.drawImage(image, left, top, image.width * scale, image.height * scale)

    const color = stage.color.getImageData(0, 0, cols, rows)
    const bounds = {
      left: Math.ceil(left) + 1,
      right: Math.floor(left + image.width * scale) - 2,
      top: Math.ceil(top) + 1,
      bottom: Math.min(rows - 1, Math.floor(top + image.height * scale) - 2),
    }
    const depth = distanceInside(findBackground(color, bounds), cols, rows)
    this.outside = distanceInside(Uint8Array.from(depth, (value) => (value < 1.9 ? 1 : 0)), cols, rows)
    const shape = stage.shape.getImageData(0, 0, cols, rows)
    const [dark, bright] = [WALL.pinDeep, BACKLIGHT].map(readColor)

    for (let row = 0, i = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++, i++) {
        const p = i * 4
        // The outermost pins mix the person with the light backdrop.
        if (depth[i] < 1.9) {
          // A light behind the person separates dark hair and clothes from the wall.
          const near = Math.exp(-(((this.outside[i] - 1) / (unit * 0.62)) ** 2))
          for (let c = 0; c < 3; c++) color.data[p + c] = dark[c] + (bright[c] - dark[c]) * near
          shape.data[p + 2] = 70 * near
          continue
        }
        const x = (col - cx) / unit
        const y = (row - cy) / unit
        const luma = (color.data[p] * 0.3 + color.data[p + 1] * 0.59 + color.data[p + 2] * 0.11) / 255
        for (let c = 0; c < 3; c++) {
          // Less saturated and with more contrast, closer to a painted relief.
          const value = (color.data[p + c] / 255) * 0.78 + luma * 0.22
          color.data[p + c] = 255 * value ** 1.2 * 1.04
        }
        let height = 0.1 + 0.34 * (1 - Math.exp(-depth[i] / (unit * 0.13))) + luma * 0.16
        for (const bump of BUMPS) {
          const d = ((x - bump.x) / bump.rx) ** 2 + ((y - bump.y) / bump.ry) ** 2
          if (d < 1) height += bump.lift * Math.sqrt(1 - d)
        }
        shape.data[p] = Math.min(255, height * 255)
      }
    }
    this.shape = shape
    this.color = color
  }
}
