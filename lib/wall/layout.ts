/** Size of the wall and of the picture in it, in cells. A cell is one pin. */
export interface Layout {
  cols: number
  rows: number
  /** Cell where the picture is centered. */
  cx: number
  cy: number
  /** Half the size of the picture. Scenes draw from -1 to 1. */
  unit: number
  /** Height of a fully raised pin. */
  depth: number
  /** Pins that fit from top to bottom of the screen when the camera looks straight. */
  visible: number
  /** Pins for each one of the wall where the physics were tuned. */
  density: number
  isWide: boolean
}

const TUNED_ROWS = 148

/** The picture sits beside the text on wide screens and above it on narrow ones. */
export function buildLayout(width: number, height: number, visible: number): Layout {
  const aspect = width / height
  const isWide = aspect > 0.95
  const across = visible * aspect
  // Extra pins around the screen for when the camera tilts.
  const cols = Math.round(across * (isWide ? 1.42 : 1.9))
  const rows = Math.round(visible * (isWide ? 1.55 : 1.4))
  const density = visible / TUNED_ROWS / (isWide ? 1 : 1.4)
  return {
    cols,
    rows,
    cx: Math.round(cols * (isWide ? 0.62 : 0.5)),
    cy: Math.round(rows * (isWide ? 0.52 : 0.4)),
    unit: isWide ? visible * 0.42 : Math.min(across * 0.46, visible * 0.27),
    depth: 18 * density,
    visible,
    density,
    isWide,
  }
}
