import type { Shaders } from '../gl'
import { COPY } from './copy'
import { GROW, SHRINK, TONE } from './finish'
import { PINS_FRAGMENT, PINS_VERTEX } from './pins'
import { SETTLE } from './settle'
import { SHINE } from './shine'
import { SIMULATE } from './simulate'

/** Every pass of a frame, in order, and the copy that changes the number of pins. */
export const SHADERS = {
  settle: { fragment: SETTLE },
  simulate: { fragment: SIMULATE },
  shine: { fragment: SHINE },
  pins: { vertex: PINS_VERTEX, fragment: PINS_FRAGMENT },
  shrink: { fragment: SHRINK },
  grow: { fragment: GROW },
  tone: { fragment: TONE },
  copy: { fragment: COPY },
} satisfies Record<string, Shaders>
