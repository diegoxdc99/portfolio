import type { Layout } from './layout'

export interface Paint {
  /** From 0 (flat) to 1 (fully raised). */
  height?: number
  color?: string
  /** Amber light, from 0 to 1. */
  glow?: number
  /** How much the pin lights its own color, like a screen. */
  light?: number
  /** Height that the edges lose, so the top is round like a pill. */
  dome?: number
}

interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** Heights of a round top, from the middle to the edge. */
const ROUND = [0, 0.35, 0.6, 0.8, 0.92, 1].map((at) => ({ at, height: Math.sqrt(1 - at * at) }))

function createContext(cols: number, rows: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas')
  canvas.width = cols
  canvas.height = rows
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas 2D is not available')
  return context
}

/** Height, amber light and own light travel in the red, green and blue of a color. */
function channels(height: number, glow: number, light: number): string {
  return `rgb(${[height, glow, light].map((value) => Math.round(Math.max(0, Math.min(1, value)) * 255)).join(' ')})`
}

let turns = 0

/** Two tiny canvases, one pixel per pin: one for heights and light, one for colors. */
export class Stage {
  readonly shape: CanvasRenderingContext2D
  readonly color: CanvasRenderingContext2D
  readonly displayFont: string
  /** Changes with every scene and every stage, so still scenes know when to paint again. */
  turn = turns++
  /** Moves everything that is painted up or down, in picture units. */
  shift = 0
  /** Place and size of a video in cells, and the part of it that is shown from top to bottom. */
  media = { frame: [0, 0, 0, 0], crop: [0, 1] }
  private hasChanges = true

  constructor(readonly layout: Layout) {
    this.shape = createContext(layout.cols, layout.rows)
    this.color = createContext(layout.cols, layout.rows)
    this.displayFont = getComputedStyle(document.documentElement).getPropertyValue('--font-hubot') || 'sans-serif'
  }

  /** Whether something was painted since the last call. */
  takeChanges(): boolean {
    const { hasChanges } = this
    this.hasChanges = false
    return hasChanges
  }

  /** Another scene is about to paint. */
  handOver(): void {
    this.turn = turns++
    this.shift = 0
    this.media = { frame: [0, 0, 0, 0], crop: [0, 1] }
  }

  clear(color: string, height = 0): void {
    const { cols, rows } = this.layout
    this.paint({ color, height }, (context) => context.fillRect(0, 0, cols, rows))
  }

  /** Whole pictures, one pixel per pin. */
  put(shape: ImageData, color: ImageData): void {
    this.hasChanges = true
    this.shape.putImageData(shape, 0, 0)
    this.color.putImageData(color, 0, 0)
  }

  /** Rectangle by its center, aligned to whole pins. A round top bends along its short side. */
  rect(x: number, y: number, width: number, height: number, paint: Paint, radius = 0): void {
    const box = this.box(x, y, width, height)
    const isTall = box.height > box.width
    const middle = isTall ? box.left + box.width / 2 : box.top + box.height / 2
    const reach = Math.min(box.width, box.height) / 2
    const round = (context: CanvasRenderingContext2D) =>
      isTall
        ? context.createLinearGradient(middle - reach, 0, middle + reach, 0)
        : context.createLinearGradient(0, middle - reach, 0, middle + reach)
    this.paint(
      paint,
      (context) => {
        if (!radius) return context.fillRect(box.left, box.top, box.width, box.height)
        context.beginPath()
        context.roundRect(box.left, box.top, box.width, box.height, Math.min(reach, radius * this.layout.unit))
        context.fill()
      },
      (context) => ({ gradient: round(context), isMirrored: true }),
    )
  }

  disc(x: number, y: number, radius: number, paint: Paint): void {
    const [left, top, size] = [this.col(x), this.row(y), radius * this.layout.unit]
    this.paint(
      paint,
      (context) => {
        context.beginPath()
        context.arc(left, top, size, 0, Math.PI * 2)
        context.fill()
      },
      (context) => ({ gradient: context.createRadialGradient(left, top, 0, left, top, size), isMirrored: false }),
    )
  }

  /** Shape by its corners, which can be round. */
  polygon(points: number[][], paint: Paint, radius = 0): void {
    const corners = points.map(([x, y]) => [this.col(x), this.row(y)])
    this.paint(paint, (context) => {
      context.beginPath()
      corners.forEach(([x, y], i) => {
        const [nextX, nextY] = corners[(i + 1) % corners.length]
        if (!i) context.moveTo((corners.at(-1)![0] + x) / 2, (corners.at(-1)![1] + y) / 2)
        context.arcTo(x, y, (x + nextX) / 2, (y + nextY) / 2, radius * this.layout.unit)
      })
      context.closePath()
      context.fill()
    })
  }

  /** Text by its center. It gets smaller when it does not fit in the given width. */
  text(value: string, x: number, y: number, size: number, paint: Paint, fit = Infinity): void {
    const { unit } = this.layout
    this.paint(paint, (context) => {
      context.font = `700 ${size * unit}px ${this.displayFont}`
      const excess = context.measureText(value).width / (fit * unit)
      if (excess > 1) context.font = `700 ${(size * unit) / excess}px ${this.displayFont}`
      context.textAlign = 'center'
      context.textBaseline = 'alphabetic'
      // Centered by the drawn letters, not by the line box.
      const box = context.measureText(value)
      const rise = (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2
      context.fillText(value, this.col(x), this.row(y) + rise)
    })
  }

  /** Cells that a rectangle covers. */
  box(x: number, y: number, width: number, height: number): Box {
    const { unit } = this.layout
    return {
      left: Math.round(this.col(x - width / 2)),
      top: Math.round(this.row(y - height / 2)),
      width: Math.max(1, Math.round(width * unit)),
      height: Math.max(1, Math.round(height * unit)),
    }
  }

  private col(x: number): number {
    return this.layout.cx + x * this.layout.unit
  }

  private row(y: number): number {
    return this.layout.cy + (y + this.shift) * this.layout.unit
  }

  private paint(
    { height, color, glow = 0, light = 0, dome = 0 }: Paint,
    draw: (context: CanvasRenderingContext2D) => void,
    round?: (context: CanvasRenderingContext2D) => { gradient: CanvasGradient; isMirrored: boolean },
  ): void {
    this.hasChanges = true
    if (height !== undefined) {
      this.shape.fillStyle = channels(height, glow, light)
      if (dome && round) {
        const { gradient, isMirrored } = round(this.shape)
        for (const { at, height: part } of ROUND) {
          const stop = channels(height - dome * (1 - part), glow, light)
          if (isMirrored) gradient.addColorStop(0.5 - at / 2, stop)
          gradient.addColorStop(isMirrored ? 0.5 + at / 2 : at, stop)
        }
        this.shape.fillStyle = gradient
      }
      draw(this.shape)
    }
    if (color) {
      this.color.fillStyle = color
      draw(this.color)
    }
  }
}
