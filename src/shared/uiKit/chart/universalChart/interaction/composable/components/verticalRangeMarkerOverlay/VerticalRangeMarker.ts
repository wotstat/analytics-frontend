import type { Point } from '../../../../utils/Point'
import type { SectionRange } from '../../../../utils/axisSections'
import { classNames } from '../../../../utils/utils'

const NAMESPACE = 'http://www.w3.org/2000/svg'

function rangeHeight([start, end]: SectionRange) {
  return Math.max(1, Math.abs(end - start))
}

export function verticalRangeContains(x: number, range: SectionRange, width: number, point: Point) {
  const halfWidth = width / 2
  const halfHeight = rangeHeight(range) / 2
  const dx = Math.abs(point.x - x)
  const dy = Math.abs(point.y - (range[0] + range[1]) / 2)
  if (halfWidth <= 0 || dx > halfWidth || dy > halfHeight) return false

  const radiusY = Math.min(halfWidth, halfHeight)
  const capY = Math.max(0, dy - (halfHeight - radiusY))
  return (dx / halfWidth) ** 2 + (capY / radiusY) ** 2 <= 1
}

export class VerticalRangeMarker {
  readonly target: SVGRectElement
  private readonly masks: SVGRectElement[]
  private readonly maskPadding: number
  private classes?: string

  constructor(root: Element, targetMasks: readonly Element[], classes: string, width: number, maskWidth: number) {
    this.target = this.createRect(root, width, 'currentColor')
    this.maskPadding = (maskWidth - width) / 2
    const masks = this.maskPadding > 0 ? targetMasks : []
    this.masks = masks.map(mask => this.createRect(mask, maskWidth, 'black'))
    this.setClasses(classes)
  }

  setClasses(classes: string) {
    if (this.classes === classes) return
    this.classes = classes

    const className = classNames(classes, 'hover-marker-vertical-range').join(' ')
    this.target.setAttribute('class', className)
    for (const mask of this.masks) mask.setAttribute('class', className)
  }

  setColor(color?: string) {
    this.target.style.color = color ?? ''
  }

  renderLayout(x: number, range: SectionRange) {
    const [start, end] = range
    const height = rangeHeight(range)
    const top = (start + end - height) / 2
    this.place(this.target, x, top, height)

    const { maskPadding } = this
    for (const mask of this.masks) this.place(mask, x, top - maskPadding, height + 2 * maskPadding)
  }

  dispose() {
    this.target.remove()
    for (const mask of this.masks) mask.remove()
  }

  private createRect(parent: Element, width: number, fill: string) {
    const rect = document.createElementNS(NAMESPACE, 'rect')
    rect.setAttribute('width', width.toString())
    rect.setAttribute('rx', (width / 2).toString())
    rect.setAttribute('fill', fill)

    parent.appendChild(rect)
    return rect
  }

  private place(rect: SVGRectElement, x: number, y: number, height: number) {
    rect.setAttribute('x', (x - rect.width.baseVal.value / 2).toString())
    rect.setAttribute('y', y.toString())
    rect.setAttribute('height', height.toString())
  }
}
