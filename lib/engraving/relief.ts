import { distanceInside, findBackground } from '@/lib/silhouette'

/** What the shader needs to know about the photo, four values per pixel. */
export interface Relief {
  /** Red is light, green is height, blue is the person, alpha is the halo around it. */
  data: Uint8Array
  size: number
}

const SIZE = 400
/** Head and folded arms, as fractions of the photo: closer to the viewer than the rest. */
const BUMPS = [
  { x: 0.5, y: 0.32, rx: 0.14, ry: 0.2, lift: 0.42 },
  { x: 0.485, y: 0.35, rx: 0.04, ry: 0.06, lift: 0.14 },
  { x: 0.53, y: 0.84, rx: 0.34, ry: 0.16, lift: 0.26 },
]
const HALO = 0.12
/** Size of the details that get more contrast, like eyes and glasses, in pixels. */
const DETAIL = 7

const clamp = (value: number) => Math.min(1, Math.max(0, value))

function bumpAt(x: number, y: number): number {
  return BUMPS.reduce((height, bump) => {
    const d = ((x - bump.x) / bump.rx) ** 2 + ((y - bump.y) / bump.ry) ** 2
    return d < 1 ? height + bump.lift * (1 - d) : height
  }, 0)
}

/** Average of the pixels around each one, first along rows and then along columns. */
function blur(values: Float32Array, reach: number): Float32Array {
  return [1, SIZE].reduce((source, step) => {
    return source.map((_, i) => {
      const [row, col] = [Math.floor(i / SIZE), i % SIZE]
      const position = step === 1 ? col : row
      let sum = 0
      for (let k = -reach; k <= reach; k++) sum += source[i + (Math.min(SIZE - 1, Math.max(0, position + k)) - position) * step]
      return sum / (reach * 2 + 1)
    })
  }, values)
}

/** Turns a portrait over a plain backdrop into light, height and outline. */
export function carveRelief(image: HTMLImageElement): Relief {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('No 2D canvas')
  context.drawImage(image, 0, 0, SIZE, SIZE)
  const photo = context.getImageData(0, 0, SIZE, SIZE)

  const person = findBackground(photo, { left: 1, right: SIZE - 2, top: 1, bottom: SIZE - 1 })
  const inside = distanceInside(person, SIZE, SIZE)
  const outside = distanceInside(Uint8Array.from(person, (value) => 1 - value), SIZE, SIZE)
  const light = Float32Array.from(person, (_, i) => {
    const [r, g, b] = photo.data.subarray(i * 4, i * 4 + 3)
    return (r * 0.3 + g * 0.59 + b * 0.11) / 255
  })
  const around = blur(light, DETAIL)
  const data = new Uint8Array(SIZE * SIZE * 4)

  for (let row = 0, i = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++, i++) {
      const p = i * 4
      const [x, y] = [col / SIZE, row / SIZE]
      if (!person[i]) {
        const edge = clamp(Math.min(x, 1 - x) / 0.12) * clamp(y / 0.08)
        data[p + 3] = 255 * edge * Math.exp(-((outside[i] / SIZE / HALO) ** 2))
        continue
      }
      // A dark contour keeps the person apart from the halo.
      const contour = clamp((inside[i] - 0.6) / 2.4)
      const rise = 1 - Math.exp(-inside[i] / (SIZE * 0.045))
      data[p] = 255 * clamp((light[i] - 0.08) / 0.8 + (light[i] - around[i]) * 1.5) * contour
      data[p + 1] = 255 * clamp(rise * (0.34 + bumpAt(x, y)) + light[i] * 0.1 * rise)
      data[p + 2] = 255
    }
  }
  return { data, size: SIZE }
}
