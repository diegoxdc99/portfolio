import { mix, parseColor, scale, toLight, type Rgb } from './color'
import { WALL } from './palette'
import type { Mood } from './types'

const DARK: Mood = { sun: 1.15, sky: 0.5, rim: 0.7, rimColor: '#8fb4ff', lamp: 1, form: 0.8 }
const LIGHT: Mood = { sun: 0.82, sky: 0.86, rim: 0.4, rimColor: '#8fb4ff', lamp: 0, form: 0.7 }

const unit = (way: number[]) => way.map((value) => value / Math.hypot(...way)) as Rgb
/** Low lights, so the pins throw long shadows. Right, up and out of the wall. */
const SUN: Rgb = [-0.66, 0.6, 0.46]
const RIM = unit([220, 30, 62])

const colorOf = (hex: string) => toLight(parseColor(hex))
const SUN_COLOR = colorOf('#fff1de')
const SKY_COLOR = colorOf('#dfe7ff')
const GROUND_COLOR = colorOf('#4a4744')
const LAMP_COLOR = colorOf('#ffd9a8')
const SIGNAL = colorOf(WALL.signal)
const SHADES = [parseColor(WALL.background), parseColor(WALL.backgroundLight)] as const

export type Light = ReturnType<Lights['read']>

/** The lights of the wall. They change slowly from the mood of one scene to the next. */
export class Lights {
  /** Direction of the sun: right, up and out of the wall. */
  private sun = unit(SUN)
  private now: Mood = { ...DARK }
  private rimColor = colorOf(DARK.rimColor)
  /** From 0, a dark wall, to 1, a light one. */
  private tone = 0

  move(mood: Partial<Mood> | undefined, isLight: boolean, ease: number): void {
    const wanted = { ...(isLight ? LIGHT : DARK), ...mood }
    for (const key of ['sun', 'sky', 'rim', 'lamp', 'form'] as const) this.now[key] += (wanted[key] - this.now[key]) * ease
    this.rimColor = mix(this.rimColor, colorOf(wanted.rimColor), ease)
    this.tone += (Number(isLight) - this.tone) * ease
  }

  /** The sun moves a little with the pointer, or with the hand that holds the phone. */
  aim(x: number, y: number): void {
    this.sun = unit([SUN[0] + x * 0.3, SUN[1] + y * 0.25, SUN[2]])
  }

  /** Direction of the sun in cells, where rows go down. */
  get sunInCells(): Rgb {
    return [this.sun[0], -this.sun[1], this.sun[2]]
  }

  /** Color behind the text, as seen on screen. */
  get shade(): Rgb {
    return mix(SHADES[0], SHADES[1], this.tone)
  }

  get background(): Rgb {
    return toLight(this.shade)
  }

  get bloom(): number {
    return 1 - this.tone * 0.75
  }

  /** Values for the pins. The lamp follows the pointer over the wall. */
  read(lamp: { x: number; y: number; height: number; power: number; reach: number }) {
    const { now } = this
    return {
      uSun: this.sun,
      uSunColor: scale(SUN_COLOR, now.sun),
      uRim: RIM,
      uRimColor: scale(this.rimColor, now.rim),
      uSky: scale(SKY_COLOR, now.sky),
      uGround: scale(GROUND_COLOR, now.sky),
      uLamp: [lamp.x, lamp.y, lamp.height],
      uLampColor: scale(LAMP_COLOR, lamp.power * now.lamp),
      uLampReach: lamp.reach,
      uSignal: SIGNAL,
      uBackground: this.background,
      uRelief: now.form,
    }
  }
}
