import type { Scene, SceneSpec } from '../types'
import { BarsScene } from './bars'
import { ChargeScene } from './charge'
import { ClipScene } from './clip'
import { DosesScene } from './doses'
import { OkScene } from './ok'
import { EmblemScene } from './emblem'
import { PortraitScene } from './portrait'

export function createScene(spec: SceneSpec, isCalm: boolean): Scene {
  switch (spec.kind) {
    case 'portrait':
      return new PortraitScene(spec.src, spec.depthSrc)
    case 'charge':
      return new ChargeScene()
    case 'emblem':
      return new EmblemScene(spec.emblem, spec.index, isCalm)
    case 'clip':
      return new ClipScene(spec.clip, isCalm)
    case 'doses':
      return new DosesScene()
    case 'bars':
      return new BarsScene(spec.bars, spec.ends)
    case 'ok':
      return new OkScene()
  }
}
