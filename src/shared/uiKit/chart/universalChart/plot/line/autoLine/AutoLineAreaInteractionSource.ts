import { geometryFromRanges } from '../../../interaction/core/InteractionGeometry'
import type { InteractionHit } from '../../../interaction/core/InteractionHit'
import type { InteractionResolveContext } from '../../../interaction/core/InteractionResolver'
import type { InteractionTag } from '../../../interaction/core/InteractionSource'
import { Selection } from '../../../interaction/core/Selection'
import type { Axis } from '../../../utils/Axis'
import type { Point } from '../../../utils/Point'
import { collectSegmentIntersections, sectionRangesFromIntersections, type SectionRange } from '../../../utils/axisSections'
import { AutoLineInteractionSource } from './AutoLineInteractionSource'
import { collectSubpathIntersections, subpathDirection, type StrokeSubpath } from './utils/LineStrokeSampler'

const FILL_EDGE_MARGIN = 0.1

type AreaPlotAccess<T extends Point> = {
  isActive: () => boolean
  isLinear: () => boolean
  points: () => readonly (T | null)[]
  subpaths: () => readonly StrokeSubpath[]
  target: () => SVGPathElement | null
  edges: () => Iterable<readonly [top: StrokeSubpath, bottom: StrokeSubpath]>
}

export type LineAreaHit<T extends Point = Point> = InteractionHit<{ points: readonly (T | null)[] }, 'line-area'>

export class AutoLineAreaInteractionSource<T extends Point = Point> extends AutoLineInteractionSource<T> {
  constructor(private readonly plot: AreaPlotAccess<T>, tag?: InteractionTag) {
    super(
      plot.points,
      () => ({ getSubpaths: plot.subpaths }),
      () => {
        const target = plot.target()
        return target ? [target] : []
      },
      tag,
      plot.isActive,
    )
  }

  contains(): Selection<LineAreaHit<T>> {
    return new LineAreaContainsSelection(this)
  }

  sectionsAt(axis: Axis, coordinate: number): readonly SectionRange[] {
    if (!this.isActive()) return []
    const target = this.plot.target()
    if (!Number.isFinite(coordinate) || !target?.getAttribute('d')) return []

    if (axis === 'horizontal') {
      const section = this.horizontalSectionAt(coordinate)
      if (section !== undefined) return section ? [section] : []
    }
    return this.sectionsFromOutline(target, axis, coordinate)
  }

  private sectionsFromOutline(target: SVGPathElement, axis: Axis, coordinate: number): readonly SectionRange[] {
    const intersections: SectionRange[] = []
    for (const [top, bottom] of this.plot.edges()) {
      collectSubpathIntersections(top, axis, coordinate, intersections)
      collectSubpathIntersections(bottom, axis, coordinate, intersections)

      collectSegmentIntersections(top.end, bottom.start, axis, coordinate, intersections)
      collectSegmentIntersections(bottom.end, top.start, axis, coordinate, intersections)
    }

    return sectionRangesFromIntersections(target, axis, coordinate, intersections)
  }

  private horizontalSectionAt(x: number): SectionRange | null | undefined {
    if (!this.plot.isLinear()) return undefined

    const intersections: SectionRange[] = []
    for (const [top, bottom] of this.plot.edges()) {
      if (top.start.x !== bottom.end.x || top.end.x !== bottom.start.x) return undefined
      const direction = subpathDirection(top, 'x')
      if (!direction || subpathDirection(bottom, 'x') !== -direction) return undefined

      const start = Math.min(top.start.x, top.end.x)
      const end = Math.max(top.start.x, top.end.x)
      if (x < start - FILL_EDGE_MARGIN || x > end + FILL_EDGE_MARGIN) continue

      // A single band has two crossings. Ends and overlapping contours use the SVG fill rule.
      if (intersections.length || x <= start + FILL_EDGE_MARGIN || x >= end - FILL_EDGE_MARGIN) return undefined
      collectSubpathIntersections(top, 'horizontal', x, intersections)
      collectSubpathIntersections(bottom, 'horizontal', x, intersections)
    }

    if (!intersections.length) return null
    const first = intersections[0][0]
    const second = intersections[1][0]
    if (Math.abs(first - second) <= 2 * FILL_EDGE_MARGIN) return undefined
    return [Math.min(first, second), Math.max(first, second)]
  }

  hitAt(pointer: Point): LineAreaHit<T> | null {
    if (!this.isActive()) return null
    const target = this.plot.target()
    if (!target?.getAttribute('d') || !Number.isFinite(pointer.x) || !Number.isFinite(pointer.y)) return null

    const section = this.horizontalSectionAt(pointer.x)
    if (section === null) return null

    const { y } = pointer
    if (section && (y < section[0] - FILL_EDGE_MARGIN || y > section[1] + FILL_EDGE_MARGIN)) return null

    const inside = section && y > section[0] + FILL_EDGE_MARGIN && y < section[1] - FILL_EDGE_MARGIN
    if (!inside && !target.isPointInFill(pointer)) return null

    const ranges = section ? [section] : this.sectionsFromOutline(target, 'horizontal', pointer.x)
    const range = ranges.find(([start, end]) => start <= y && y <= end) ?? [y, y]

    return {
      kind: 'line-area',
      sourceId: this.id,
      interactionTag: this.tag,
      datum: { points: this.points },
      identity: this.seriesIdentity,
      memberships: [],
      geometry: geometryFromRanges(pointer, [pointer.x, pointer.x], range),
      geometryFor: () => null,
      distance: 0,
      contains: true,
      targets: [target],
    }
  }
}

class LineAreaContainsSelection<T extends Point> extends Selection<LineAreaHit<T>> {
  constructor(private readonly source: AutoLineAreaInteractionSource<T>) {
    super([source])
  }

  resolve(ctx: InteractionResolveContext): readonly LineAreaHit<T>[] {
    const pointer = ctx.input.pointer
    if (!pointer) return []
    const hit = this.source.hitAt(pointer.point)
    return hit ? [hit] : []
  }
}
