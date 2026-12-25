export interface Bounds {
  left: number
  right: number
  top: number
  bottom: number
}

/** Fills the plain gray backdrop from its edges. Returns 1 where the person is. */
export function findBackground({ data, width, height }: ImageData, bounds: Bounds): Uint8Array {
  const person = new Uint8Array(width * height)
  for (let row = bounds.top; row <= bounds.bottom; row++) {
    person.fill(1, row * width + bounds.left, row * width + bounds.right + 1)
  }
  const isBackdrop = (i: number) => {
    const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]
    return Math.max(r, g, b) - Math.min(r, g, b) < 16 && r > 150
  }
  const queue: number[] = []
  const visit = (i: number) => {
    if (!person[i] || !isBackdrop(i)) return
    person[i] = 0
    queue.push(i)
  }
  for (let col = bounds.left; col <= bounds.right; col++) visit(bounds.top * width + col)
  for (let row = bounds.top; row <= bounds.bottom; row++) {
    visit(row * width + bounds.left)
    visit(row * width + bounds.right)
  }
  while (queue.length) {
    const i = queue.pop() as number
    visit(i - 1)
    visit(i + 1)
    visit(i - width)
    if (i + width < person.length) visit(i + width)
  }
  return person
}

/** Distance from each inner cell to the outline, in cells. The bottom edge is not an outline. */
export function distanceInside(mask: Uint8Array, cols: number, rows: number): Float32Array {
  const distance = Float32Array.from(mask, (inside) => (inside ? 1e4 : 0))
  const relax = (i: number, from: number, cost: number) => {
    if (from >= 0 && from < distance.length) distance[i] = Math.min(distance[i], distance[from] + cost)
  }
  for (let i = 0; i < distance.length; i++) {
    relax(i, i - 1, 1)
    relax(i, i - cols, 1)
    relax(i, i - cols - 1, Math.SQRT2)
    relax(i, i - cols + 1, Math.SQRT2)
  }
  for (let i = cols * rows - 1; i >= 0; i--) {
    relax(i, i + 1, 1)
    if (mask[i + cols]) {
      relax(i, i + cols, 1)
      relax(i, i + cols + 1, Math.SQRT2)
      relax(i, i + cols - 1, Math.SQRT2)
    }
  }
  return distance
}
