import { geometryFromRanges } from '../../../interaction/core/InteractionGeometry'
import type { InteractionHit } from '../../../interaction/core/InteractionHit'
import type { InteractionResolveContext } from '../../../interaction/core/InteractionResolver'
import type { InteractionTag } from '../../../interaction/core/InteractionSource'
import { Selection } from '../../../interaction/core/Selection'
import type { Axis } from '../../../utils/Axis'
import type { Point } from '../../../utils/Point'
import { collectSegmentIntersections, sectionRangesFromIntersections, type SectionRange } from '../../../utils/axisSections'
import { AutoLineInteractionSource } from './AutoLineInteractionSource'
import { collectSubpathIntersections, type StrokeSubpath } from './utils/LineStrokeSampler'

type AreaPlotAccess<T extends Point> = {
  isActive: () => boolean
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

    const intersections: SectionRange[] = []
    for (const [top, bottom] of this.plot.edges()) {
      collectSubpathIntersections(top, axis, coordinate, intersections)
      collectSubpathIntersections(bottom, axis, coordinate, intersections)

      const topEnd = top.curves.at(-1)?.to ?? top.start
      const bottomEnd = bottom.curves.at(-1)?.to ?? bottom.start
      collectSegmentIntersections(topEnd, bottom.start, axis, coordinate, intersections)
      collectSegmentIntersections(bottomEnd, top.start, axis, coordinate, intersections)
    }

    return sectionRangesFromIntersections(target, axis, coordinate, intersections)
  }

  hitAt(pointer: Point): LineAreaHit<T> | null {
    if (!this.isActive()) return null
    const target = this.plot.target()
    if (!target?.isPointInFill(pointer)) return null

    const ranges = this.sectionsAt('horizontal', pointer.x)
    const range = ranges.find(([start, end]) => start <= pointer.y && pointer.y <= end) ?? [pointer.y, pointer.y]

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
