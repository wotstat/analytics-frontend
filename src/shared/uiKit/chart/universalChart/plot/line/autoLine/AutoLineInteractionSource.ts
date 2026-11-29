import { geometryFromPoint } from '../../../interaction/core/InteractionGeometry'
import { InteractionHit } from '../../../interaction/core/InteractionHit'
import { InteractionResolveContext } from '../../../interaction/core/InteractionResolver'
import { Selection } from '../../../interaction/core/Selection'
import { InteractionSource, InteractionTag } from '../../../interaction/core/InteractionSource'
import type { InteractionTrajectory } from '../../../interaction/core/InteractionBinding'
import { ChartSpace } from '../../../utils/ChartSpace'
import { Point } from '../../../utils/Point'
import { axisCoordinate, type Axis } from '../../../utils/Axis'
import { pointOnSubpathsAtAxis, sampleOrNearestAtAxis, StrokeProjection, StrokeSubpath } from './utils/LineStrokeSampler'

export type LinePointHit<T extends Point = Point> = InteractionHit<T, 'line-point'> & {
  readonly pointIndex: number
}

export type NearestByAxisOptions = {
  maxAxisDistance?: number
}

type LineGeometry = {
  readonly getSubpaths: () => readonly StrokeSubpath[]
}

export type StrokeGeometry = LineGeometry & {
  readonly nearestPoint: (point: Point, margin: number) => StrokeProjection | null
  readonly target: SVGPathElement | null
  readonly halfWidth: number
}

export type NearStrokeOptions = {
  maxDistance: number
}

export type LineStrokeDatum<T extends Point = Point> = {
  readonly points: readonly (T | null)[]
}

export type LineStrokeMeta = {
  readonly subpathIndex: number
}

export type LineStrokeHit<T extends Point = Point> = InteractionHit<LineStrokeDatum<T>, 'line-stroke'> & {
  readonly meta: LineStrokeMeta
}

export abstract class AutoLineInteraction<T extends Point = Point> {

  abstract readonly sources: readonly AutoLineInteractionSource<T>[]

  static union<const TInputs extends readonly AutoLineInteractionInput[]>(
    ...inputs: TInputs
  ): AutoLineInteraction<PointOf<TInputs[number]>> {
    type TPoint = PointOf<TInputs[number]>
    const sources = inputs.flatMap(input => {
      const interaction = 'interaction' in input ? input.interaction : input
      return interaction.sources
    }) as AutoLineInteractionSource<TPoint>[]
    return new AutoLineInteractionUnion(sources)
  }

  union<U extends Point>(other: AutoLineInteractionInput<U>): AutoLineInteraction<T | U> {
    return AutoLineInteraction.union(this, other)
  }

  nearestByAxis(axis: Axis, options: NearestByAxisOptions = {}): Selection<LinePointHit<T>> {
    return new NearestByAxisSelection(this.sources, axis, options)
  }

  nearStroke(options: NearStrokeOptions): Selection<LineStrokeHit<T>> {
    return new NearStrokeSelection(this.sources, options)
  }

  alongAxis(axis: Axis, options: NearestByAxisOptions = {}): InteractionTrajectory {
    const coordinateKey = axisCoordinate(axis)
    const sources = new Map(this.sources.map(source => [source.id, source]))
    return {
      axis,
      sample: (hit, point) => {
        const source = sources.get(hit.sourceId)
        if (!source || hit.kind !== 'line-point') return null
        return source.sampleOrNearest(axis, point[coordinateKey], hit.geometry.anchor, options)
      },
    }
  }
}

class AutoLineInteractionUnion<T extends Point> extends AutoLineInteraction<T> {
  constructor(readonly sources: readonly AutoLineInteractionSource<T>[]) {
    super()
  }
}

type AutoLineInteractionInput<T extends Point = Point> =
  | AutoLineInteraction<T>
  | { readonly interaction: AutoLineInteraction<T> }

type PointOf<TInput> =
  TInput extends { readonly interaction: AutoLineInteraction<infer TPoint> } ? TPoint :
  TInput extends AutoLineInteraction<infer TPoint> ? TPoint : never

export class AutoLineInteractionSource<T extends Point = Point> extends AutoLineInteraction<T> implements InteractionSource {

  readonly sources: readonly AutoLineInteractionSource<T>[] = [this]
  readonly id = Symbol('AutoLineInteractionSource')
  protected readonly seriesIdentity = { sourceId: this.id, kind: 'series', key: 'series' }

  constructor(
    private readonly getPoints: () => readonly (T | null)[],
    private readonly getGeometry: () => LineGeometry | StrokeGeometry,
    private readonly targets: () => readonly SVGElement[],
    readonly tag?: InteractionTag,
    protected readonly isActive: () => boolean = () => true,
  ) {
    super()
  }

  get points(): readonly (T | null)[] {
    return this.isActive() ? this.getPoints() : []
  }

  getTargets(tag: InteractionTag): readonly SVGElement[] {
    return this.isActive() && this.tag === tag ? this.targets() : []
  }

  pointAtAxis(axis: Axis, value: number, target: Point): Point | null {
    if (!this.isActive()) return null
    return pointOnSubpathsAtAxis(this.getGeometry().getSubpaths(), axis, value, target)
  }

  sampleOrNearest(axis: Axis, value: number, target: Point, options: NearestByAxisOptions = {}): Point | null {
    if (!this.isActive()) return null
    return sampleOrNearestAtAxis(this.getGeometry().getSubpaths(), axis, value, target, options.maxAxisDistance)
  }

  nearStrokeHit(point: Point, maxDistance: number): LineStrokeHit<T> | null {
    if (!this.isActive()) return null
    const geometry = this.getGeometry()
    if (!('nearestPoint' in geometry)) return null
    const { nearestPoint, target, halfWidth } = geometry
    if (!target) return null

    const projection = nearestPoint(point, Math.max(maxDistance, halfWidth))
    if (!projection) return null

    const contains = projection.distance <= halfWidth
    if (!contains && projection.distance > maxDistance) return null

    return {
      kind: 'line-stroke',
      sourceId: this.id,
      interactionTag: this.tag,
      datum: { points: this.points },
      identity: this.seriesIdentity,
      memberships: [],
      geometry: geometryFromPoint(projection.anchor),
      geometryFor: () => null,
      distance: projection.distance,
      contains,
      targets: [target],
      meta: { subpathIndex: projection.subpathIndex }
    }
  }

  createPointHit(point: T, index: number, space: ChartSpace, pointer: Point): LinePointHit<T> | null {
    const anchor = space.chartToLayout(point)
    if (!Number.isFinite(anchor.x) || !Number.isFinite(anchor.y)) return null

    return {
      kind: 'line-point',
      sourceId: this.id,
      interactionTag: this.tag,
      datum: point,
      identity: { sourceId: this.id, kind: 'item', key: index },
      memberships: [this.seriesIdentity],
      geometry: geometryFromPoint(anchor),
      geometryFor: () => null,
      distance: Math.hypot(anchor.x - pointer.x, anchor.y - pointer.y),
      contains: false,
      targets: [],
      pointIndex: index
    }
  }
}

function isEligible<T extends Point>(point: T | null, space: ChartSpace): point is T {
  return point !== null && space.bounds.contains(point)
}

class NearestByAxisSelection<T extends Point> extends Selection<LinePointHit<T>> {

  constructor(
    private readonly sources: readonly AutoLineInteractionSource<T>[],
    private readonly selectedAxis: Axis,
    private readonly options: NearestByAxisOptions
  ) {
    super(sources)
  }

  resolve(ctx: InteractionResolveContext): readonly LinePointHit<T>[] {
    const pointer = ctx.input.pointer
    if (!pointer) return []

    const space = ctx.space
    const scale = space.chartToLocalScale()
    const axisScale = this.selectedAxis === 'horizontal' ? scale.scaleX : scale.scaleY
    const target = this.selectedAxis === 'horizontal' ? space.layoutToChartX(pointer.point.x) : space.layoutToChartY(pointer.point.y)

    let bestValue = 0
    let bestDistance = Infinity

    for (const source of this.sources) {
      for (const point of source.points) {
        if (!isEligible(point, space)) continue

        const value = this.selectedAxis === 'horizontal' ? point.x : point.y
        const distance = Math.abs(value - target) * axisScale
        if (distance < bestDistance) {
          bestDistance = distance
          bestValue = value
        }
      }
    }

    if (bestDistance === Infinity) return []
    if (bestDistance > (this.options.maxAxisDistance ?? Infinity)) return []

    const hits: LinePointHit<T>[] = []
    for (const source of this.sources) {
      const points = source.points

      for (let i = 0; i < points.length; i++) {
        const point = points[i]
        if (!isEligible(point, space)) continue
        if ((this.selectedAxis === 'horizontal' ? point.x : point.y) !== bestValue) continue

        const hit = source.createPointHit(point, i, space, pointer.point)
        if (hit) hits.push(hit)
      }
    }

    return hits
  }
}

class NearStrokeSelection<T extends Point> extends Selection<LineStrokeHit<T>> {

  constructor(
    private readonly sources: readonly AutoLineInteractionSource<T>[],
    private readonly options: NearStrokeOptions
  ) {
    super(sources)
  }

  resolve(ctx: InteractionResolveContext): readonly LineStrokeHit<T>[] {
    const pointer = ctx.input.pointer
    if (!pointer) return []

    const hits: LineStrokeHit<T>[] = []
    for (const source of this.sources) {
      const hit = source.nearStrokeHit(pointer.point, this.options.maxDistance)
      if (hit) hits.push(hit)
    }

    return hits
  }
}
