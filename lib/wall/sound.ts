import { loadImage } from '@/lib/image'
import { mix, parseColor, scale } from './color'
import { WALL } from './palette'
import type { Stage } from './stage'

/** Frames of sound per second, the same as the video. */
const RATE = 30
const HEIGHT = 0.7
const [QUIET, LOUD] = [WALL.pinDeep, WALL.ceramic].map(parseColor)

interface Ribbon {
  /** One row per frame and one column per band. Red is the height of the pins, green their light. */
  relief: HTMLCanvasElement
  light: HTMLCanvasElement
  /** Silence is dark and loud sound is clear. */
  ink: HTMLCanvasElement
  frames: number
}

function tint(image: HTMLImageElement, paint: (value: number) => [number, number, number]): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  // The file has time from left to right. On the wall it goes from top to bottom.
  canvas.width = image.naturalHeight
  canvas.height = image.naturalWidth
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is not available')
  context.transform(0, 1, 1, 0, 0, 0)
  context.drawImage(image, 0, 0)
  const picture = context.getImageData(0, 0, canvas.width, canvas.height)
  for (let p = 0; p < picture.data.length; p += 4) picture.data.set(paint(picture.data[p] / 255), p)
  context.putImageData(picture, 0, 0)
  return canvas
}

/** The real sound of a clip, made by scripts/clip-sound.py, as a relief that flows with the video. */
export class Sound {
  private ribbon: Ribbon | null = null

  constructor(clip: string) {
    void loadImage(`/project/${clip}-sound.webp`).then(
      (image) => {
        this.ribbon = {
          relief: tint(image, (value) => [value * HEIGHT * 255, 0, value * 26]),
          light: tint(image, (value) => [0, value * 255, 0]),
          ink: tint(image, (value) => scale(mix(QUIET, LOUD, Math.min(1, value * 1.5)), 255)),
          frames: image.naturalWidth,
        }
      },
      // The video is enough.
      () => {},
    )
  }

  /** The present is the lower edge, in amber. Older sound moves up and settles. */
  draw(stage: Stage, x: number, width: number, height: number, seconds: number): void {
    stage.rect(x, 0, width + 0.1, height + 0.1, { height: 0.12, color: WALL.pinDeep }, 0.05)
    if (!this.ribbon) return
    const { relief, light, ink, frames } = this.ribbon
    const box = stage.box(x, 0, width, height)
    const bottom = box.top + box.height
    // The whole clip is a bit longer than the panel.
    const row = (box.height / frames) * 1.5
    const flow = (context: CanvasRenderingContext2D, picture: HTMLCanvasElement, rows: number) => {
      context.save()
      context.beginPath()
      context.rect(box.left, bottom - rows, box.width, rows)
      context.clip()
      for (const loop of [0, 1]) {
        context.drawImage(picture, box.left, bottom - (seconds * RATE + loop * frames) * row, box.width, frames * row)
      }
      context.restore()
    }
    const { shape, color } = stage
    flow(color, ink, box.height)
    flow(shape, relief, box.height)
    const settle = shape.createLinearGradient(0, box.top, 0, bottom)
    settle.addColorStop(0, 'rgb(70 70 70)')
    settle.addColorStop(0.75, 'white')
    shape.globalCompositeOperation = 'multiply'
    shape.fillStyle = settle
    shape.fillRect(box.left, box.top, box.width, box.height)
    shape.globalCompositeOperation = 'lighter'
    flow(shape, light, row * 6)
    shape.globalCompositeOperation = 'source-over'
  }
}
