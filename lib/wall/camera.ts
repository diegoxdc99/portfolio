import type { Layout } from './layout'
import type { Pose } from './types'

type Vec3 = [number, number, number]

/** Half the vertical field of view, as a slope. */
const SLOPE = Math.tan((13 * Math.PI) / 180)

/** Where the picture sits on the screen. */
export interface Lens {
  aspect: number
  /** Moves the picture to the right and up, as fractions of the screen. */
  right: number
  up: number
  /** Distance to the wall, in cells. */
  range: number
}

/** Distance that fits this many pins from top to bottom of the screen. */
export const rangeFor = (rows: number) => rows / 2 / SLOPE

/**
 * Looks at the wall from any angle. One unit is one pin: x goes right, y goes up and
 * z comes out of the wall.
 */
export class Camera {
  readonly matrix = new Float32Array(16)
  eye: Vec3 = [0, 0, 1]
  private axes: [Vec3, Vec3, Vec3] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
  private lens: Lens = { aspect: 1, right: 0, up: 0, range: 1 }

  place({ tilt, turn, pan, x, y }: Omit<Pose, 'distance'>, unit: number, lens: Lens): void {
    const [st, ct, sr, cr, sp, cp] = [tilt, turn, pan].flatMap((angle) => [Math.sin(angle), Math.cos(angle)])
    // Turn, then tilt, then pan. Each axis is one column of that rotation.
    const right: Vec3 = [cr * cp - sr * st * sp, sr * cp + cr * st * sp, -ct * sp]
    const up: Vec3 = [-sr * ct, cr * ct, st]
    const back: Vec3 = [cr * sp + sr * st * cp, sr * sp - cr * st * cp, ct * cp]
    this.axes = [right, up, back]
    this.lens = lens
    this.eye = [x * unit + back[0] * lens.range, -y * unit + back[1] * lens.range, back[2] * lens.range]

    const [near, far] = [lens.range * 0.2, lens.range * 3]
    const [sx, sy] = [1 / (SLOPE * lens.aspect), 1 / SLOPE]
    const [a, b] = [(far + near) / (near - far), (2 * far * near) / (near - far)]
    const moved = this.axes.map((axis) => -axis.reduce((sum, value, i) => sum + value * this.eye[i], 0))
    for (let i = 0; i < 4; i++) {
      const [vx, vy, vz] = i < 3 ? [right[i], up[i], back[i]] : moved
      this.matrix.set([sx * vx - 2 * lens.right * vz, sy * vy - 2 * lens.up * vz, a * vz + (i === 3 ? b : 0), -vz], i * 4)
    }
  }

  /** Where a point of the wall is seen, from -1 to 1. */
  project(x: number, y: number, z: number): [number, number] {
    const m = this.matrix
    const w = m[3] * x + m[7] * y + m[11] * z + m[15]
    return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w]
  }

  /** The point at this height that is seen at a place of the screen. Null when it looks over the wall. */
  cast(screenX: number, screenY: number, height: number): [number, number] | null {
    const { aspect, right, up } = this.lens
    const [vx, vy] = [(screenX - 2 * right) * SLOPE * aspect, (screenY - 2 * up) * SLOPE]
    const way = [0, 1, 2].map((i) => this.axes[0][i] * vx + this.axes[1][i] * vy - this.axes[2][i])
    const distance = (height - this.eye[2]) / way[2]
    return distance > 0 ? [this.eye[0] + way[0] * distance, this.eye[1] + way[1] * distance] : null
  }

  /** Block of cells that covers the screen, so the rest is not drawn: first column and row, and size. */
  window({ cols, rows, cx, cy, depth }: Layout): { col: number; row: number; across: number; down: number } {
    const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-depth, depth * 1.5].map((z) => this.cast(x, y, z))))
    if (corners.includes(null)) return { col: 0, row: 0, across: cols, down: rows }
    const points = corners as [number, number][]
    const range = (values: number[], size: number) => {
      const from = Math.max(0, Math.floor(Math.min(...values)) - 1)
      return [from, Math.max(1, Math.min(size, Math.ceil(Math.max(...values)) + 2) - from)]
    }
    const [col, across] = range(points.map(([x]) => cx + x), cols)
    const [row, down] = range(points.map(([, y]) => cy - y), rows)
    return { col, row, across, down }
  }
}
