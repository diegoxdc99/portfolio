import { distanceInside, distanceOutside, findBackground } from '@/lib/silhouette'
import { loadImage } from '@/lib/image'
import type { Field } from '../field'
import { WALL } from '../palette'
import type { Stage } from '../stage'
import type { Mood, Pose, Scene } from '../types'

/** Part of the photo that fills the picture, as fractions of its size. Narrow screens have fewer pins, so the face gets closer. */
const CROPS = { wide: { x: 0.25, y: 0.07, size: 0.63 }, narrow: { x: 0.235, y: 0.075, size: 0.55 } }
/** Light of its own, so shadows between pins do not hide the features. */
const SELF_LIGHT = 30
/** Extra contrast for small features, like the eyes. */
const SHARPNESS = 0.45
const BACKLIGHT = '#b4c0cf'

const readColor = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))

interface Relief {
  shape: ImageData
  color: ImageData
  /** Distance from the person to each pin of the background. */
  outside: Float32Array
}

/** The photo as relief, with the real depth of each point. */
export class PortraitScene implements Scene {
  readonly pose: Pose = { tilt: 0.06, turn: 0.02, pan: -0.2, distance: 0.94, x: 0, y: 0.02 }
  readonly mood: Partial<Mood> = { sun: 0.95, sky: 0.36, rim: 0.4, rimColor: '#ffab5e' }
  /** The photo and its depth map. */
  private images: HTMLImageElement[] = []
  private relief: Relief | null = null
  /** Stage and turn of the last painting. The picture is still, so once is enough. */
  private stage: Stage | null = null
  private painted = -1

  constructor(src: string, depthSrc: string, onLoad: () => void) {
    void Promise.all([src, depthSrc].map(loadImage)).then((images) => {
      this.images = images
      onLoad()
    }, () => {})
  }

  draw(stage: Stage, field: Field): void {
    const [photo, depthMap] = this.images
    if (!photo || !depthMap) return stage.clear(WALL.pin, 0.03)
    if (this.painted === stage.turn) return
    // The photo can arrive after the wall. It still comes out from the middle.
    if (!this.relief) field.reveal(stage.layout.cx, stage.layout.cy)
    if (!this.relief || this.stage !== stage) this.relief = this.carve(stage, photo, depthMap)
    this.stage = stage
    this.painted = stage.turn
    stage.put(this.relief.shape, this.relief.color)
    field.setContour(this.relief.outside, stage.layout.unit * 0.3)
  }

  private carve(stage: Stage, image: HTMLImageElement, depthMap: HTMLImageElement): Relief {
    const { cols, rows, cx, cy, unit } = stage.layout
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
    const person = findBackground(color, bounds)
    const depth = distanceInside(person, cols, rows)
    // The outermost pins mix the person with the light backdrop, so they belong to the wall.
    for (let i = 0; i < person.length; i++) person[i] = depth[i] < 1.9 ? 0 : 1
    const outside = distanceOutside(person, cols, rows)
    const shape = stage.shape.getImageData(0, 0, cols, rows)
    const [from, to, relief] = [color.data.slice(), color.data, shape.data]
    const lightAt = (p: number) => ((from[p] ?? 0) * 0.3 + (from[p + 1] ?? 0) * 0.59 + (from[p + 2] ?? 0) * 0.11) / 255
    const [dark, bright] = [WALL.pinDeep, BACKLIGHT].map(readColor)

    // A plain loop: it goes over a hundred thousand pins while the page loads.
    for (let i = 0, p = 0; i < person.length; i++, p += 4) {
      if (!person[i]) {
        // A light behind the person separates dark hair and clothes from the wall.
        const halo = Math.exp(-(((outside[i] - 1) / (unit * 0.62)) ** 2))
        for (let c = 0; c < 3; c++) to[p + c] = dark[c] + (bright[c] - dark[c]) * halo
        relief[p + 2] = 60 * halo
        continue
      }
      const light = lightAt(p)
      const around = (lightAt(p - 8) + lightAt(p + 8) + lightAt(p - 8 * cols) + lightAt(p + 8 * cols)) / 4
      const detail = 1 + ((light - around) / Math.max(0.2, light)) * SHARPNESS
      for (let c = 0; c < 3; c++) {
        // Without the purple light on the glasses the eyes can be seen.
        const own = c === 2 && from[p] > from[p + 1] ? Math.min(from[p + 2], from[p + 1]) : from[p + c]
        // Less saturated and with more contrast, closer to a painted relief.
        to[p + c] = 255 * ((own / 255) * 0.78 + light * 0.22) ** 1.25 * 1.04 * detail
      }
      const rise = 1 - Math.exp(-depth[i] / (unit * 0.05))
      relief[p] = 255 * (0.08 + 0.12 * rise) + near[p] * 0.72 * rise
      relief[p + 2] = SELF_LIGHT
    }
    return { shape, color, outside }
  }
}
