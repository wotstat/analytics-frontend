import type { Point } from '../../../../utils/Point'
import { classNames, type Classes } from '../../../../utils/utils'
import { createInteractionBinding, type InteractionBinding, type PresentedHit } from '../../../core/InteractionBinding'
import type { InteractionFrame } from '../../../core/InteractionFrame'
import type { InteractionHit } from '../../../core/InteractionHit'
import type { InteractionComponent } from '../../InteractionController'
import { VerticalRangeMarker, verticalRangeContains, type VerticalRange } from './VerticalRangeMarker'

type Options<THit extends InteractionHit> = {
  binding: InteractionBinding<readonly PresentedHit<THit>[]>
  rangeForHit: (hit: THit, anchor: Point, frame: InteractionFrame) => VerticalRange | null
  markerClasses?: Classes
  classesForHit?: (hit: THit) => Classes
  colorForHit?: (hit: THit) => string | undefined
  targetMasks?: readonly Element[]
  size?: number
  maskSize?: number
}

type PlannedRange<THit> = { hit: THit, x: number, range: VerticalRange, span: number, classes: string }
type PlacedMarker = { marker: VerticalRangeMarker, classes: string }

export class VerticalRangeMarkerOverlay<THit extends InteractionHit = InteractionHit> implements InteractionComponent {
  private readonly root = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  private readonly rangePlan = createInteractionBinding(frame => this.planRanges(frame))
  private readonly size: number
  private readonly maskSize: number
  private markers: PlacedMarker[] = []
  private rendered: PlannedRange<THit>[] = []

  constructor(private readonly options: Options<THit>) {
    this.size = options.size ?? 4
    this.maskSize = options.maskSize ?? 8
    this.root.classList.add('hover-markers')
  }

  attach(root: SVGGElement): void {
    const parent = this.root.parentNode
    if (parent && parent !== root) throw new Error('VerticalRangeMarkerOverlay is already attached to another controller')
    root.appendChild(this.root)
  }

  detach(): void {
    for (const { marker } of this.markers) marker.dispose()
    this.markers = []
    this.rendered = []
    this.root.remove()
  }

  /** Use the current frame for hover, or the last rendered ranges for a click. */
  hitAt(point: Point, frame?: InteractionFrame): THit | undefined {
    const ranges = frame ? this.rangePlan.read(frame) : this.rendered
    return ranges.findLast(({ x, range }) => verticalRangeContains(x, range, this.size, point))?.hit
  }

  refreshColors(): void {
    for (const [index, { hit }] of this.rendered.entries()) {
      this.markers[index].marker.setColor(this.options.colorForHit?.(hit))
    }
  }

  renderInteraction(frame: InteractionFrame): void {
    if (!this.root.parentNode) return
    const ranges = this.rangePlan.read(frame)
    while (this.markers.length > ranges.length) this.markers.pop()!.marker.dispose()

    for (const [index, { hit, x, range, classes }] of ranges.entries()) {
      let placed = this.markers[index]
      if (!placed || placed.classes !== classes) {
        const marker = new VerticalRangeMarker(this.root, this.options.targetMasks ?? [], classes, this.size, this.maskSize)
        if (placed) {
          this.root.insertBefore(marker.target, placed.marker.target)
          placed.marker.dispose()
        }
        placed = this.markers[index] = { marker, classes }
      }
      placed.marker.setColor(this.options.colorForHit?.(hit))
      placed.marker.renderLayout(x, range)
    }

    this.rendered = ranges
  }

  private planRanges(frame: InteractionFrame) {
    const ranges: PlannedRange<THit>[] = []
    const { binding, rangeForHit, markerClasses, classesForHit } = this.options
    for (const { hit, anchor } of binding.read(frame)) {
      if (!anchor) continue
      const range = rangeForHit(hit, anchor, frame)
      if (!range || !range.every(Number.isFinite)) continue

      ranges.push({
        hit,
        x: anchor.x,
        range,
        span: Math.abs(range[1] - range[0]),
        classes: classNames('hover-marker', markerClasses, classesForHit?.(hit)).join(' '),
      })
    }

    return ranges.sort((left, right) => right.span - left.span)
  }
}
