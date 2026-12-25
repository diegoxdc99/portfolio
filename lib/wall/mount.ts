import type { Wall } from './wall'
import type { WallOptions } from './types'

interface MountOptions extends WallOptions {
  onReady: (wall: Wall) => void
}

const isControl = (target: EventTarget | null) =>
  target instanceof Element && target.closest('a, button, input, [data-solid]') !== null

/** Loads the wall and connects it to scroll, pointer and tab visibility. */
export function mountWall({ onReady, ...options }: MountOptions): () => void {
  let wall: Wall | null = null
  const cleanup = new AbortController()
  const { signal } = cleanup
  const sizes = new ResizeObserver(() => wall?.measure())

  async function load() {
    const { Wall } = await import('./wall')
    // Digits drawn on the wall need the display font.
    await document.fonts.ready
    if (signal.aborted) return
    wall = new Wall(options)
    sizes.observe(document.body)
    if (!document.hidden) wall.start()
    onReady(wall)
  }

  let timer = 0
  window.addEventListener(
    'resize',
    () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => wall?.resize(), 120)
    },
    { signal },
  )
  window.addEventListener('pointermove', (event) => wall?.move(event.clientX, event.clientY), { signal, passive: true })
  document.documentElement.addEventListener('pointerleave', () => wall?.release(), { signal })
  window.addEventListener(
    'pointerup',
    (event) => {
      if (event.pointerType !== 'mouse') wall?.release()
    },
    { signal },
  )
  window.addEventListener('pointercancel', () => wall?.release(), { signal })
  window.addEventListener(
    'click',
    (event) => {
      if (isControl(event.target)) return
      wall?.strike(event.clientX, event.clientY)
      if (window.matchMedia('(hover: none)').matches) wall?.release()
    },
    { signal },
  )
  document.addEventListener('visibilitychange', () => (document.hidden ? wall?.stop() : wall?.start()), { signal })

  // Without WebGL the page still reads well, only the wall is missing.
  void load().catch(() => {})

  return () => {
    cleanup.abort()
    window.clearTimeout(timer)
    sizes.disconnect()
    wall?.dispose()
  }
}
