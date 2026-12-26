/** Degrees that count as a full turn of the hand. */
const RANGE = 14
/** How fast the resting position follows the hand, so any posture works. */
const SETTLE = 0.006

const limit = (value: number) => Math.max(-1, Math.min(1, value))

/** How much a phone moved from the position in which it is being held. */
export class HandTilt {
  private rest: [number, number] | null = null

  /** Angles of the device and of its screen, in degrees. Returns right and up, from -1 to 1. */
  read(beta: number, gamma: number, screenAngle: number): [number, number] {
    // On its side, the two angles trade places.
    const turned: Record<number, [number, number]> = { 90: [beta, -gamma], 180: [-gamma, -beta], 270: [-beta, gamma] }
    const [x, y] = turned[screenAngle] ?? [gamma, beta]
    this.rest ??= [x, y]
    this.rest = [this.rest[0] + (x - this.rest[0]) * SETTLE, this.rest[1] + (y - this.rest[1]) * SETTLE]
    return [limit((x - this.rest[0]) / RANGE), limit((this.rest[1] - y) / RANGE)]
  }
}

/** Follows the hand on phones that share their orientation without asking. */
export function followTilt(onTilt: (x: number, y: number) => void, signal: AbortSignal): void {
  const hand = new HandTilt()
  window.addEventListener(
    'deviceorientation',
    ({ beta, gamma }) => {
      if (beta === null || gamma === null) return
      onTilt(...hand.read(beta, gamma, window.screen.orientation?.angle ?? 0))
    },
    { signal },
  )
}
