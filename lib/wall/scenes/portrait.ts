import { distanceInside, findBackground } from '@/lib/silhouette'
import { loadImage } from '@/lib/image'
import { WALL } from '../palette'
import type { Layout, Stage } from '../stage'
import type { Mood, Pose, Scene } from '../types'

/** Part of the photo that fills the picture, as fractions of its size. Narrow screens have fewer pins, so the face gets closer. */
const CROPS = { wide: { x: 0.25, y: 0.07, size: 0.63 }, narrow: { x: 0.235, y: 0.075, size: 0.55 } }
/** Light of its own, so shadows between pins do not hide the features. */
const SELF_LIGHT = 34
/** Extra contrast for small features, like the eyes. */
const SHARPNESS = 0.45

const BACKLIGHT = '#c4cbd3'

const readColor = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))

/** One smooth wave, ready to be read thousands of times per frame. */
const WAVES = Uint8Array.from({ length: 256 }, (_, i) => 62 * (0.5 + 0.5 * Math.sin((i / 256) * Math.PI * 2)) ** 3)

/** The photo as relief, with the real depth of each point. */
export class PortraitScene implements Scene {
  readonly pose: Pose = { tilt: 0.06, turn: 0.02, pan: -0.2, distance: 0.94, x: 0, y: 0.02 }
  readonly mood: Mood = { sun: 2.7, sky: 0.28, rim: 1.8, rimColor: '#ff9a3c' }
  /** The photo and its depth map. */
  private images: HTMLImageElement[] = []
  private layout: Layout | null = null
  private shape: ImageData | null = null
  private color: ImageData | null = null
  /** Distance from the person to each pin of the background. */
  private outside: Float32Array | null = null

  constructor(src: string, depthSrc: string) {
    void Promise.all([src, depthSrc].map(loadImage)).then((images) => (this.images = images), () => {})
  }

  draw(stage: Stage, time: number): void {
    const [photo, depthMap] = this.images
    if (photo && depthMap && this.layout !== stage.layout) this.carve(stage, photo, depthMap)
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

  private carve(stage: Stage, image: HTMLImageElement, depthMap: HTMLImageElement): void {
    const { cols, rows, cx, cy, unit } = stage.layout
    this.layout = stage.layout
    stage.clear(WALL.pin, 0.03)
    const crop = cols > rows ? CROPS.wide : CROPS.narrow
    const scale = (unit * 2) / (crop.size * image.width)
    const left = cx - unit - crop.x * image.width * scale
    const top = cy - unit - crop.y * image.height * scale
    const place = [left, top, image.width * scale, image.height * scale] as const
    stage.color.imageSmoothingQuality = 'high'
    stage.color.drawImage(depthMap, ...place)
    const near = stage.color.getImageData(0, 0, cols, rows).data
    stage.color.drawImage(image, ...place)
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
    const source = color.data.slice()
    const lightAt = (p: number) => (source[p] * 0.3 + source[p + 1] * 0.59 + source[p + 2] * 0.11) / 255
    const [dark, bright] = [WALL.pinDeep, BACKLIGHT].map(readColor)

    for (let row = 0, i = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++, i++) {
        const p = i * 4
        // The outermost pins mix the person with the light backdrop.
        if (depth[i] < 1.9) {
          // A light behind the person separates dark hair and clothes from the wall.
          const halo = Math.exp(-(((this.outside[i] - 1) / (unit * 0.62)) ** 2))
          for (let c = 0; c < 3; c++) color.data[p + c] = dark[c] + (bright[c] - dark[c]) * halo
          shape.data[p + 2] = 70 * halo
          continue
        }
        // Without the purple light on the glasses the eyes can be seen.
        if (source[p] > source[p + 1]) color.data[p + 2] = Math.min(source[p + 2], source[p + 1])
        const luma = lightAt(p)
        const around = [-2, 2, -2 * cols, 2 * cols].reduce((sum, step) => sum + lightAt(p + step * 4) / 4, 0)
        const detail = 1 + ((luma - (Number.isNaN(around) ? luma : around)) / Math.max(0.2, luma)) * SHARPNESS
        for (let c = 0; c < 3; c++) {
          // Less saturated and with more contrast, closer to a painted relief.
          const value = (color.data[p + c] / 255) * 0.78 + luma * 0.22
          color.data[p + c] = 255 * value ** 1.25 * 1.04 * detail
        }
        const rise = 1 - Math.exp(-depth[i] / (unit * 0.05))
        shape.data[p] = 255 * (0.08 + 0.12 * rise) + near[p] * 0.72 * rise
        shape.data[p + 2] = SELF_LIGHT
      }
    }
    this.shape = shape
    this.color = color
  }
}
