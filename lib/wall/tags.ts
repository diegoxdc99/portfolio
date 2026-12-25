import { Vector3, type PerspectiveCamera } from 'three'
import { MAX_HEIGHT } from './field'
import type { Tag } from './types'

const SHIFT = { center: '-50%', end: '-100%', start: '0%' } as const

/** HTML labels that follow points of the wall. The same text is in the page, so they are decorative. */
export class Tags {
  private readonly elements = new Map<string, HTMLSpanElement>()
  private readonly point = new Vector3()

  constructor(private readonly host: HTMLElement) {}

  update(tags: Tag[], camera: PerspectiveCamera, unit: number, width: number, height: number, opacity: number): void {
    const used = new Set<string>()
    for (const tag of tags) {
      used.add(tag.id)
      const element = this.elements.get(tag.id) ?? this.create(tag.id)
      if (element.textContent !== tag.text) element.textContent = tag.text
      const align = tag.align ?? 'center'
      this.point.set(tag.x * unit, -tag.y * unit, tag.height * MAX_HEIGHT).project(camera)
      const x = ((this.point.x + 1) / 2) * width
      const y = ((1 - this.point.y) / 2) * height
      const lift = align === 'center' ? '-100%' : '-50%'
      element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${SHIFT[align]}, ${lift})`
      element.style.opacity = opacity.toFixed(2)
    }
    for (const [id, element] of this.elements) {
      if (used.has(id)) continue
      element.remove()
      this.elements.delete(id)
    }
  }

  dispose(): void {
    this.host.replaceChildren()
    this.elements.clear()
  }

  private create(id: string): HTMLSpanElement {
    const element = document.createElement('span')
    element.className = 'wall-tag'
    this.host.append(element)
    this.elements.set(id, element)
    return element
  }
}
