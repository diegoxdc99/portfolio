import { loadImage } from '@/lib/image'
import type { Field } from '../field'
import { createVideo } from '../media'
import { WALL } from '../palette'
import { Sound } from '../sound'
import type { Stage } from '../stage'
import type { Pose, Scene } from '../types'

const HEIGHT = 2
/** The video keeps its vertical shape, and its sound goes next to it. */
const VIDEO = { x: -0.42, width: (HEIGHT * 9) / 16 }
const SOUND = { x: 0.62, width: 0.72 }

interface Clip {
  cover: HTMLImageElement | null
  video: HTMLVideoElement | null
  sound: Sound
}

/** A project video played on the pins: brighter areas stand out more. */
export class ClipScene implements Scene {
  readonly firmness = 3
  readonly pose: Pose = { tilt: 0.34, turn: -0.12, pan: 0, distance: 1.06, x: 0, y: -0.04 }
  private readonly clips = new Map<string, Clip>()
  private isActive = false
  /** Frame that is already on the wall. */
  private shown = ''

  constructor(
    private id: string,
    private readonly isCalm: boolean,
    private readonly onLoad: () => void,
  ) {
    this.load()
  }

  play(id: string): void {
    this.clips.get(this.id)?.video?.pause()
    this.id = id
    this.load()
  }

  enter(): void {
    this.isActive = true
    this.shown = ''
    this.load()
  }

  leave(): void {
    this.isActive = false
    this.clips.get(this.id)?.video?.pause()
  }

  dispose(): void {
    for (const { video } of this.clips.values()) {
      video?.pause()
      video?.removeAttribute('src')
      video?.load()
    }
  }

  draw(stage: Stage, field: Field): void {
    const clip = this.clips.get(this.id)
    const video = clip?.video && clip.video.readyState >= 2 ? clip.video : null
    const source = video ?? clip?.cover
    const key = `${this.id} ${video ? video.currentTime : source ? 'cover' : ''} ${stage.turn}`
    if (this.shown === key) return
    this.shown = key
    stage.clear(WALL.pin, 0.02)
    stage.rect(VIDEO.x, 0, VIDEO.width + 0.1, HEIGHT + 0.1, { height: 0.3, color: WALL.pinDeep }, 0.05)
    // Without motion the sound of the whole clip is shown at once.
    clip?.sound.draw(stage, SOUND.x, SOUND.width, HEIGHT, video && !this.isCalm ? video.currentTime : 4)
    if (!source) return
    field.setMedia(source)
    const { left, top, width, height } = stage.box(VIDEO.x, 0, VIDEO.width, HEIGHT)
    stage.media = { frame: [left, top, width, height], crop: [0, 1] }
  }

  private load(): void {
    const { id } = this
    const clip = this.clips.get(id) ?? { cover: null, video: null, sound: new Sound(id) }
    if (!this.clips.has(id)) {
      this.clips.set(id, clip)
      void loadImage(`/project/${id}.webp`).then((image) => {
        clip.cover = image
        this.onLoad()
      }, () => {})
    }
    if (this.isCalm || !this.isActive) return
    clip.video ??= createVideo(`/project/${id}.mp4`)
    // The browser may refuse to play, for example in low power mode. The cover stays.
    clip.video.play().catch(() => {})
  }
}
