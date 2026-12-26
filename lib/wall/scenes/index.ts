import type { Scene, SceneSpec } from '../types'
import { BarsScene } from './bars'
import { CareerScene } from './career'
import { ClipScene } from './clip'
import { DosesScene } from './doses'
import { OkScene } from './ok'
import { PortraitScene } from './portrait'

/** `wake` draws a still wall again, for pictures that arrive late. */
export function createScene(spec: SceneSpec, isCalm: boolean, wake: () => void): Scene {
  switch (spec.kind) {
    case 'portrait':
      return new PortraitScene(spec.src, spec.depthSrc, wake)
    case 'career':
      return new CareerScene(spec.jobs, isCalm)
    case 'clip':
      return new ClipScene(spec.clip, isCalm, wake)
    case 'doses':
      return new DosesScene()
    case 'bars':
      return new BarsScene(spec.bars, spec.ends)
    case 'ok':
      return new OkScene()
  }
}
