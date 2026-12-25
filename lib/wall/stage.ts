export interface Paint {
  /** From 0 (flat) to 1 (fully raised). */
  height?: number
  color?: string
  /** Amber light, from 0 to 1. */
  glow?: number
  /** How much the pin lights its own color, like a screen. */
  light?: number
}

export interface Layout {
  cols: number
  rows: number
  /** Cell where the picture is centered. */
  cx: number
  cy: number
  /** Half the size of the picture, in cells. Scenes draw from -1 to 1. */
  unit: number
}

function createContext(cols: number, rows: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas')
  canvas.width = cols
  canvas.height = rows
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas 2D is not available')
  return context
}

/** Two tiny canvases, one pixel per pin: one for heights and light, one for colors. */
export class Stage {
  readonly shape: CanvasRenderingContext2D
  readonly color: CanvasRenderingContext2D
  readonly displayFont: string

  constructor(readonly layout: Layout) {
    this.shape = createContext(layout.cols, layout.rows)
    this.color = createContext(layout.cols, layout.rows)
    this.displayFont = getComputedStyle(document.documentElement).getPropertyValue('--font-hubot') || 'sans-serif'
  }

  px(value: number): number {
    return Math.round(value * this.layout.unit)
  }

  clear(color: string, height = 0): void {
    const { cols, rows } = this.layout
    this.paint({ color, height }, (context) => context.fillRect(0, 0, cols, rows))
  }

  /** Rectangle by its center, aligned to whole pins. */
  rect(x: number, y: number, width: number, height: number, paint: Paint): void {
    const left = Math.round(this.layout.cx + (x - width / 2) * this.layout.unit)
    const top = Math.round(this.layout.cy + (y - height / 2) * this.layout.unit)
    const w = Math.max(1, this.px(width))
    const h = Math.max(1, this.px(height))
    this.paint(paint, (context) => context.fillRect(left, top, w, h))
  }

  disc(x: number, y: number, radius: number, paint: Paint): void {
    const { cx, cy, unit } = this.layout
    this.paint(paint, (context) => {
      context.beginPath()
      context.arc(cx + x * unit, cy + y * unit, radius * unit, 0, Math.PI * 2)
      context.fill()
    })
  }

  polygon(points: number[][], paint: Paint): void {
    const { cx, cy, unit } = this.layout
    this.paint(paint, (context) => {
      context.beginPath()
      for (const [x, y] of points) context.lineTo(cx + x * unit, cy + y * unit)
      context.fill()
    })
  }

  text(value: string, x: number, y: number, size: number, paint: Paint): void {
    const { cx, cy, unit } = this.layout
    this.paint(paint, (context) => {
      context.font = `700 ${size * unit}px ${this.displayFont}`
      context.textAlign = 'center'
      context.textBaseline = 'alphabetic'
      // Centered by the drawn letters, not by the line box.
      const box = context.measureText(value)
      const rise = (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2
      context.fillText(value, cx + x * unit, cy + y * unit + rise)
    })
  }

  /** Adds amber light without touching the height. */
  ring(col: number, row: number, radius: number, width: number, glow: number): void {
    const { shape } = this
    shape.globalCompositeOperation = 'lighter'
    shape.strokeStyle = `rgb(0 ${Math.round(glow * 255)} 0)`
    shape.lineWidth = width
    shape.beginPath()
    shape.arc(col, row, radius, 0, Math.PI * 2)
    shape.stroke()
    shape.globalCompositeOperation = 'source-over'
  }

  read(): { data: Uint8ClampedArray; color: Uint8ClampedArray } {
    const { cols, rows } = this.layout
    return {
      data: this.shape.getImageData(0, 0, cols, rows).data,
      color: this.color.getImageData(0, 0, cols, rows).data,
    }
  }

  private paint({ height, color, glow = 0, light = 0 }: Paint, draw: (context: CanvasRenderingContext2D) => void) {
    if (height !== undefined) {
      const channels = [height, glow, light].map((value) => Math.round(Math.max(0, Math.min(1, value)) * 255))
      this.shape.fillStyle = `rgb(${channels.join(' ')})`
      draw(this.shape)
    }
    if (color) {
      this.color.fillStyle = color
      draw(this.color)
    }
  }
}
