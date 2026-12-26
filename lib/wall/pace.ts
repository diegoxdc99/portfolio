/** Pins from top to bottom of the screen, and the sharpest picture worth drawing with them. */
export const LEVELS = [
  { rows: 236, ratio: 2 },
  { rows: 200, ratio: 1.5 },
  { rows: 170, ratio: 1.25 },
  { rows: 140, ratio: 1 },
  { rows: 112, ratio: 0.75 },
] as const

/** Milliseconds per frame. */
const SMOOTH = 17.6
const SLOW = 22
const HOPELESS = 90
/** Time that is ignored after a change, and time that is measured before the next one. */
const REST = 500
const WINDOW = 700
/** Smooth windows in a row that prove there is room for more detail. */
const PROOF = 3
/** Slow windows in a row that prove the opposite. One alone can be a video that starts. */
const DOUBT = 2
/** Times slower than SLOW that need no second proof. */
const TERRIBLE = 3

/** Chooses how much detail a device can draw, from how long its frames take. */
export class Pace {
  private rest = REST
  private time = 0
  private frames = 0
  private proof = 0
  private doubt = 0
  private hasDropped = false

  constructor(
    /** Place in LEVELS. */
    public level: number,
  ) {}

  /** Not even the lowest level is smooth enough to be animated. */
  isHopeless = false

  /** Takes the milliseconds of one frame. Returns true when the level changed. */
  measure(elapsed: number): boolean {
    if (this.rest > 0) {
      this.rest -= elapsed
      return false
    }
    this.time += elapsed
    this.frames++
    if (this.time < WINDOW) return false
    const average = this.time / this.frames
    this.time = 0
    this.frames = 0
    return average > SLOW ? this.drop(average) : this.raise(average)
  }

  /** Forgets the current window: the page comes back from the background, or another scene starts. */
  restart(): void {
    this.rest = REST
    this.time = 0
    this.frames = 0
  }

  private drop(average: number): boolean {
    const last = LEVELS.length - 1
    this.proof = 0
    if (++this.doubt < DOUBT && average < SLOW * TERRIBLE) return false
    this.doubt = 0
    this.hasDropped = true
    this.isHopeless = this.level === last && average > HOPELESS
    if (this.level === last) return false
    // Very slow devices should not have to wait for every level.
    this.level = Math.min(last, this.level + (average > SLOW * TERRIBLE ? 3 : average > SLOW * 1.6 ? 2 : 1))
    this.rest = REST
    return true
  }

  private raise(average: number): boolean {
    this.doubt = 0
    this.proof = average < SMOOTH ? this.proof + 1 : 0
    // A device that was slow once stays where it is, or it would go up and down forever.
    if (this.proof < PROOF || this.level === 0 || this.hasDropped) return false
    this.proof = 0
    this.level--
    this.rest = REST
    return true
  }
}
