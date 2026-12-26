export type Rgb = [number, number, number]

/** "#ff9d2e" as three numbers from 0 to 1. */
export function parseColor(hex: string): Rgb {
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as Rgb
}

/** From the values of a screen to amounts of light. */
export const toLight = (color: Rgb) => color.map((value) => value ** 2.2) as Rgb

export const mix = (from: Rgb, to: Rgb, amount: number) => from.map((value, i) => value + (to[i] - value) * amount) as Rgb

export const scale = (color: Rgb, amount: number) => color.map((value) => value * amount) as Rgb
