import { loadImage } from '@/lib/image'
import { Engraving } from './engraving'

interface MountOptions {
  canvas: HTMLCanvasElement
  photoSrc: string
  depthSrc: string
  isCalm: boolean
  onReady: () => void
  /** Without WebGL the plain photo takes its place. */
  onFail: () => void
}

/** Connects the engraving to its size, the pointer and its visibility. */
export function mountEngraving({ canvas, photoSrc, depthSrc, isCalm, onReady, onFail }: MountOptions): () => void {
  const cleanup = new AbortController()
  const { signal } = cleanup
  let engraving: Engraving | null = null
  let isVisible = true

  const sizes = new ResizeObserver(() => engraving?.resize())
  const visibility = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting
    update()
  })

  function update() {
    if (isVisible && !document.hidden) engraving?.start()
    else engraving?.stop()
  }

  async function load() {
    const [photo, depth] = await Promise.all([photoSrc, depthSrc].map(loadImage))
    if (signal.aborted) return
    engraving = new Engraving(canvas, photo, depth, isCalm)
    sizes.observe(canvas)
    visibility.observe(canvas)
    onReady()
  }

  canvas.addEventListener('webglcontextlost', onFail, { signal })
  document.addEventListener('visibilitychange', update, { signal })
  if (!isCalm) {
    window.addEventListener('pointermove', (event) => engraving?.move(event.clientX, event.clientY), { signal, passive: true })
    document.documentElement.addEventListener('pointerleave', () => engraving?.release(), { signal })
    for (const type of ['pointerup', 'pointercancel'] as const) {
      window.addEventListener(type, (event) => event.pointerType !== 'mouse' && engraving?.release(), { signal })
    }
  }
  load().catch(() => {
    if (!signal.aborted) onFail()
  })

  return () => {
    cleanup.abort()
    sizes.disconnect()
    visibility.disconnect()
    engraving?.stop()
  }
}
