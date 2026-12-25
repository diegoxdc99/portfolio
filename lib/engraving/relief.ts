import { distanceInside, findBackground } from '@/lib/silhouette'

/** What the shader needs to know about the photo, four values per pixel. */
export interface Relief {
  /** Red is light, green is height, blue is the person, alpha is the halo around it. */
  data: Uint8Array
  size: number
}

const SIZE = 400
const HALO = 0.12
/** Size of the details that get more contrast, like eyes and glasses, in pixels. */
const DETAIL = 4

const clamp = (value: number) => Math.min(1, Math.max(0, value))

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

function readPixels(image: HTMLImageElement): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('No 2D canvas')
  context.drawImage(image, 0, 0, SIZE, SIZE)
  return context.getImageData(0, 0, SIZE, SIZE)
}

/** Turns a portrait over a plain backdrop, and its depth map, into light, height and outline. */
export function carveRelief(image: HTMLImageElement, depthMap: HTMLImageElement): Relief {
  const photo = readPixels(image)
  const depth = readPixels(depthMap).data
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
      if (!person[i]) {
        const [x, y] = [col / SIZE, row / SIZE]
        const edge = clamp(Math.min(x, 1 - x) / 0.12) * clamp(y / 0.08)
        data[p + 3] = 255 * edge * Math.exp(-((outside[i] / SIZE / HALO) ** 2))
        continue
      }
      // A dark contour keeps the person apart from the halo.
      const contour = clamp((inside[i] - 0.6) / 2.4)
      // Lines leave the backdrop without a jump.
      const rise = 1 - Math.exp(-inside[i] / (SIZE * 0.02))
      data[p] = 255 * clamp((light[i] - 0.07) / 0.86 + (light[i] - around[i]) * 0.9) * contour
      data[p + 1] = depth[p] * rise
      data[p + 2] = 255
    }
  }
  return { data, size: SIZE }
}
