import { followTilt } from './tilt'
import type { Wall } from './wall'
import type { WallOptions } from './types'

interface MountOptions extends Omit<WallOptions, 'onTooSlow'> {
  onReady: (wall: Wall) => void
  /** The device cannot draw the wall, and the page has to do without it. */
  onFail: () => void
  /** The phone shares how it is being held. Many do not, for example without https. */
  onTilt: () => void
}

const isControl = (target: EventTarget | null) =>
  target instanceof Element && target.closest('a, button, input, dialog, [data-solid]') !== null

/** Loads the wall and connects it to scroll, pointer and tab visibility. */
export function mountWall({ onReady, onFail, onTilt, ...options }: MountOptions): () => void {
  let wall: Wall | null = null
  const cleanup = new AbortController()
  const { signal } = cleanup
  const sizes = new ResizeObserver(() => wall?.measure())
  let { isCalm } = options

  /** Starts again without motion. */
  function calmDown() {
    wall?.dispose()
    wall = null
    isCalm = true
    void load()
  }

  async function load() {
    try {
      const { Wall } = await import('./wall')
      // Digits drawn on the wall need the display font.
      await document.fonts.ready
      const created = await Wall.create({ ...options, isCalm, onTooSlow: calmDown })
      // The page may have changed while the device was getting ready.
      if (signal.aborted) return created.dispose()
      wall = created
      sizes.observe(document.body)
      if (!document.hidden) wall.start()
      onReady(wall)
    } catch (error) {
      if (signal.aborted) return
      console.warn('The wall is not available:', error)
      onFail()
    }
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
  window.addEventListener('scroll', () => wall?.wake(), { signal, passive: true })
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
      if (!window.matchMedia('(hover: none)').matches) return
      wall?.release()
      // The wall answers the finger too. Browsers without vibration ignore it.
      navigator.vibrate?.(8)
    },
    { signal },
  )
  if (!options.isCalm) {
    followTilt((x, y) => {
      onTilt()
      wall?.tilt(x, y)
    }, signal)
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? wall?.stop() : wall?.start()), { signal })

  // Phones take the graphics away from pages in the background, and give them back later.
  options.canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault()
      wall?.stop()
      wall = null
    },
    { signal },
  )
  options.canvas.addEventListener('webglcontextrestored', () => void load(), { signal })

  void load()

  return () => {
    cleanup.abort()
    window.clearTimeout(timer)
    sizes.disconnect()
    wall?.dispose()
  }
}
