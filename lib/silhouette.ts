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
  // Every cell enters the list once at most.
  const pending = new Int32Array(width * height)
  let count = 0
  const visit = (i: number) => {
    if (!person[i]) return
    const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]
    const isBackdrop = r > 150 && Math.max(r, g, b) - Math.min(r, g, b) < 16
    if (!isBackdrop) return
    person[i] = 0
    pending[count++] = i
  }
  for (let col = bounds.left; col <= bounds.right; col++) visit(bounds.top * width + col)
  for (let row = bounds.top; row <= bounds.bottom; row++) {
    visit(row * width + bounds.left)
    visit(row * width + bounds.right)
  }
  while (count) {
    const i = pending[--count]
    visit(i - 1)
    visit(i + 1)
    visit(i - width)
    visit(i + width)
  }
  return person
}

const FAR = 1e4

/**
 * Exact distance from each cell to the closest one with this value, by Felzenszwalb and
 * Huttenlocher: first along the columns, and then the lowest of the parabolas of each row.
 */
function distanceTo(value: 0 | 1, mask: Uint8Array, cols: number, rows: number): Float32Array {
  const distance = new Float32Array(cols * rows)
  for (let col = 0; col < cols; col++) {
    let last = FAR
    for (let i = col; i < distance.length; i += cols) distance[i] = last = mask[i] === value ? 0 : last + 1
    for (let i = distance.length - cols + col; i >= 0; i -= cols) distance[i] = last = Math.min(distance[i], last + 1)
  }

  const line = new Float32Array(cols)
  /** Columns whose parabola is the lowest somewhere, and where each one starts to be it. */
  const owners = new Int32Array(cols)
  const starts = new Float32Array(cols + 1)
  for (let first = 0; first < distance.length; first += cols) {
    for (let col = 0; col < cols; col++) line[col] = Math.min(FAR, distance[first + col]) ** 2
    let count = 0
    for (let col = 0; col < cols; col++) {
      let start = -Infinity
      while (count) {
        const owner = owners[count - 1]
        start = (line[col] + col * col - line[owner] - owner * owner) / (2 * (col - owner))
        if (start > starts[count - 1]) break
        count--
      }
      owners[count] = col
      starts[count++] = count === 1 ? -Infinity : start
    }
    for (let col = 0, owner = 0; col < cols; col++) {
      while (owner + 1 < count && starts[owner + 1] < col) owner++
      distance[first + col] = Math.sqrt((col - owners[owner]) ** 2 + line[owners[owner]])
    }
  }
  return distance
}

/** Distance from each point of the person to the outline. The photo ends at the bottom, and that is not an outline. */
export function distanceInside(person: Uint8Array, cols: number, rows: number): Float32Array {
  const bottom = (Math.floor(person.lastIndexOf(1) / cols) + 1) * cols
  const distance = distanceTo(0, person.subarray(0, bottom), cols, bottom / cols)
  const whole = new Float32Array(cols * rows)
  whole.set(distance)
  return whole
}

/** Distance from each point of the backdrop to the person. */
export function distanceOutside(person: Uint8Array, cols: number, rows: number): Float32Array {
  return distanceTo(1, person, cols, rows)
}
