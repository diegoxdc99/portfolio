/** Curves of security printing: one path, repeated with a small offset, weaves the pattern. */

interface Ring {
  /** Number of lobes around the ring. */
  petals: number
  radius: number
  depth: number
  /** Bends the lobes to one side. */
  twist?: number
  /** Second wave that crosses the first one. */
  echo?: number
}

const TURN = Math.PI * 2
const round = (value: number) => Math.round(value * 10) / 10

/** Smooth path through the points, using the middle of each side as anchor. */
function smooth(points: [number, number][], isClosed: boolean): string {
  const middle = ([ax, ay]: [number, number], [bx, by]: [number, number]) => `${round((ax + bx) / 2)} ${round((ay + by) / 2)}`
  const last = points.length - 1
  const curves = points.slice(isClosed ? 0 : 1, last).map((point, i) => {
    const next = points[(isClosed ? i : i + 1) + 1]
    return `${round(point[0])} ${round(point[1])} ${middle(point, next)}`
  })
  if (!isClosed) return `M${middle(points[0], points[1])}Q${curves.join(' ')}`
  return `M${middle(points[last], points[0])}Q${curves.join(' ')} ${round(points[last][0])} ${round(points[last][1])} ${middle(points[last], points[0])}`
}

export function ringPath({ petals, radius, depth, twist = 0, echo = 0 }: Ring): string {
  const count = petals * 10
  return smooth(
    Array.from({ length: count }, (_, i): [number, number] => {
      const angle = (i / count) * TURN
      const wave = Math.cos(petals * angle)
      const r = radius + depth * (wave * (1 - echo) + echo * Math.cos(petals * 2 * angle))
      const bent = angle + (twist / petals) * Math.sin(petals * angle)
      return [Math.cos(bent) * r, Math.sin(bent) * r]
    }),
    true,
  )
}

interface Band {
  length: number
  height: number
  /** Distance between two crests. */
  wave: number
  /** Distance between two knots, where the band gets narrow. */
  knot: number
  /** Number of lines woven together. */
  strands: number
}

export function bandPath({ length, height, wave, knot, strands }: Band): string {
  const step = wave / 8
  const count = Math.ceil(length / step) + 1
  return Array.from({ length: strands }, (_, strand) => {
    const phase = strand / strands
    const points = Array.from({ length: count }, (_, i): [number, number] => {
      const x = i * step
      const width = 0.56 + 0.44 * Math.cos((x / knot) * TURN)
      return [x, (height / 2) * width * Math.sin((x / wave + phase) * TURN)]
    })
    return smooth(points, false)
  }).join('')
}
