import { geometryFromRanges, InteractionBounds } from '../../interaction/core/InteractionGeometry'
import { InteractionHit } from '../../interaction/core/InteractionHit'
import { InteractionResolveContext } from '../../interaction/core/InteractionResolver'
import { Selection } from '../../interaction/core/Selection'
import { InteractionSource, InteractionTag } from '../../interaction/core/InteractionSource'
import { ChartSpace } from '../../utils/ChartSpace'
import { Point } from '../../utils/Point'
import type { Axis } from '../../utils/Axis'
import { collectSegmentIntersections, sectionRangesFromIntersections, type SectionRange } from '../../utils/axisSections'

const ITEM_KEY = 'polygon'

export type PolygonHit = InteractionHit<readonly Point[][], 'polygon'>

export type PolygonPlotAccess = {
  isActive(): boolean
  contours(): readonly Point[][]
  projectedContours(space: ChartSpace): readonly Point[][]
  target(): SVGPathElement
  bounds(space: ChartSpace): InteractionBounds | null
}

export class PolygonAreaInteractionSource implements InteractionSource {

  readonly id = Symbol('PolygonAreaInteractionSource')

  constructor(
    private readonly plot: PolygonPlotAccess,
    readonly tag?: InteractionTag
  ) { }

  getTargets(tag: InteractionTag): readonly SVGElement[] {
    return this.plot.isActive() && this.tag === tag ? [this.plot.target()] : []
  }

  contains(): Selection<PolygonHit> {
    return new PolygonContainsSelection(this)
  }

  sectionsAt(axis: Axis, coordinate: number, space: ChartSpace): readonly SectionRange[] {
    if (!this.plot.isActive()) return []
    const target = this.plot.target()
    if (!Number.isFinite(coordinate) || !target.getAttribute('d')) return []

    const intersections: SectionRange[] = []
    for (const contour of this.plot.projectedContours(space)) {
      for (let index = 0; index < contour.length; index++) {
        const next = contour[(index + 1) % contour.length]
        collectSegmentIntersections(contour[index], next, axis, coordinate, intersections)
      }
    }

    return sectionRangesFromIntersections(target, axis, coordinate, intersections)
  }

  hitAt(pointer: Point, space: ChartSpace): PolygonHit | null {
    if (!this.plot.isActive()) return null
    const target = this.plot.target()

    if (!target.getAttribute('d')) return null
    if (!target.isPointInFill({ x: pointer.x, y: pointer.y })) return null

    const bounds = this.plot.bounds(space)
    if (!bounds) return null

    const anchor = { x: (bounds.minX + bounds.maxX) / 2, y: (bounds.minY + bounds.maxY) / 2 }

    return {
      kind: 'polygon',
      sourceId: this.id,
      interactionTag: this.tag,
      datum: this.plot.contours(),
      identity: { sourceId: this.id, kind: 'item', key: ITEM_KEY },
      memberships: [],
      geometry: geometryFromRanges(anchor, [bounds.minX, bounds.maxX], [bounds.minY, bounds.maxY]),
      geometryFor: () => null,
      distance: 0,
      contains: true,
      targets: [target],
    }
  }
}

class PolygonContainsSelection extends Selection<PolygonHit> {

  constructor(private readonly source: PolygonAreaInteractionSource) {
    super([source])
  }

  resolve(ctx: InteractionResolveContext): readonly PolygonHit[] {
    const pointer = ctx.input.pointer
    if (!pointer) return []

    const hit = this.source.hitAt(pointer.point, ctx.space)
    return hit ? [hit] : []
  }
}
