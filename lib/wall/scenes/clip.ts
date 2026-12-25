import { loadImage } from '@/lib/image'
import { createVideo } from '../media'
import { WALL } from '../palette'
import type { Stage } from '../stage'
import type { Pose, Scene } from '../types'

const WIDTH = 1.62
const HEIGHT = 2
/** Reading a video frame is slow, and the springs of the pins fill the gaps. */
const READS_PER_SECOND = 20

/** A project video played on the pins: brighter areas stand out more. */
export class ClipScene implements Scene {
  readonly pose: Pose = { tilt: 0.3, turn: -0.12, pan: 0, distance: 1.06, x: 0, y: -0.05 }
  private readonly videos = new Map<string, HTMLVideoElement>()
  private readonly covers = new Map<string, HTMLImageElement>()
  private isActive = false
  /** Last frame read, used until the next one is due. */
  private frame: { key: string; shape: ImageData; color: ImageData } | null = null

  constructor(
    private clip: string,
    private readonly isCalm: boolean,
  ) {
    this.loadCover()
  }

  play(clip: string): void {
    this.videos.get(this.clip)?.pause()
    this.clip = clip
    this.load()
  }

  enter(): void {
    this.isActive = true
    this.load()
  }

  leave(): void {
    this.isActive = false
    this.videos.get(this.clip)?.pause()
  }

  dispose(): void {
    for (const video of this.videos.values()) {
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }

  draw(stage: Stage): void {
    const { cx, cy, unit } = stage.layout
    stage.clear(WALL.pin, 0.02)
    stage.rect(0, 0, WIDTH + 0.1, HEIGHT + 0.1, { height: 0.3, color: WALL.pinDeep })

    const video = this.videos.get(this.clip)
    const source = video && video.readyState >= 2 ? video : this.covers.get(this.clip)
    if (!source) return
    const [left, top] = [Math.round(cx - (WIDTH / 2) * unit), Math.round(cy - (HEIGHT / 2) * unit)]
    const [width, height] = [stage.px(WIDTH), stage.px(HEIGHT)]
    const key = `${this.clip} ${width} ${source === video ? Math.floor(video.currentTime * READS_PER_SECOND) : 'cover'}`
    if (this.frame?.key === key) {
      stage.color.putImageData(this.frame.color, left, top)
      stage.shape.putImageData(this.frame.shape, left, top)
      return
    }
    const [w, h] = source instanceof HTMLVideoElement
      ? [source.videoWidth, source.videoHeight]
      : [source.naturalWidth, source.naturalHeight]
    const cropHeight = (w * HEIGHT) / WIDTH
    stage.color.drawImage(source, 0, (h - cropHeight) * 0.42, w, cropHeight, left, top, width, height)

    const color = stage.color.getImageData(left, top, width, height)
    const pixels = new ImageData(new Uint8ClampedArray(color.data), width, height)
    for (let p = 0; p < pixels.data.length; p += 4) {
      const luma = pixels.data[p] * 0.35 + pixels.data[p + 1] * 0.5 + pixels.data[p + 2] * 0.15
      pixels.data[p] = 30 + luma * 0.62
      pixels.data[p + 1] = 0
      pixels.data[p + 2] = 60
    }
    stage.shape.putImageData(pixels, left, top)
    this.frame = { key, shape: pixels, color }
  }

  private loadCover(): void {
    const { clip } = this
    if (this.covers.has(clip)) return
    void loadImage(`/project/${clip}.webp`).then((image) => this.covers.set(clip, image), () => {})
  }

  private load(): void {
    const { clip } = this
    this.loadCover()
    if (this.isCalm || !this.isActive) return
    if (!this.videos.has(clip)) this.videos.set(clip, createVideo(`/project/${clip}.mp4`))
    // The browser may refuse to play, for example in low power mode. The cover stays.
    this.videos.get(clip)?.play().catch(() => {})
  }
}
