import { InteractionHit } from './InteractionHit'
import { HoverResolver, InteractionInput } from './InteractionInput'
import { InteractionResolveContext, InteractionResolver } from './InteractionResolver'
import { InteractionSource } from './InteractionSource'
import type { InteractionAxis, InteractionKey, InteractionPivot } from './InteractionBinding'
import { selectionAnchors, selectionAxis, selectionCoordinates, selectionCursor, selectionPivot } from './utils/selectionBindings'

export type WithinOptions = {
  maxDistance: number
}

function sourcesOf(resolver: InteractionResolver): readonly InteractionSource[] {
  return resolver.interactionSources ?? []
}

function mergeSources(resolvers: readonly InteractionResolver[]): readonly InteractionSource[] {
  const result: InteractionSource[] = []
  const seen = new Set<symbol>()

  for (const resolver of resolvers) {
    for (const source of sourcesOf(resolver)) {
      if (seen.has(source.id)) continue
      seen.add(source.id)
      result.push(source)
    }
  }

  return result
}

export abstract class Selection<THit extends InteractionHit = InteractionHit> implements InteractionResolver<THit> {

  constructor(readonly interactionSources: readonly InteractionSource[] = []) { }

  abstract resolve(ctx: InteractionResolveContext): readonly THit[]

  anchors(keyForHit?: (hit: THit) => InteractionKey) {
    return selectionAnchors(this, keyForHit)
  }

  coordinates(axis: InteractionAxis, keyForHit?: (hit: THit) => InteractionKey) {
    return selectionCoordinates(this, axis, keyForHit)
  }

  axis(axis: InteractionAxis) {
    return selectionAxis(this, axis)
  }

  pivot(pivot: InteractionPivot<THit>) {
    return selectionPivot(this, pivot)
  }

  cursor() {
    return selectionCursor(this)
  }

  filter<TFiltered extends THit>(predicate: (hit: THit) => hit is TFiltered): Selection<TFiltered>
  filter(predicate: (hit: THit) => boolean): Selection<THit>
  filter(predicate: (hit: THit) => boolean): Selection<THit> {
    return new FilterSelection(this, predicate)
  }

  union<TOther extends InteractionHit>(other: InteractionResolver<TOther>): Selection<THit | TOther> {
    return new UnionSelection<THit | TOther>(this, other)
  }

  orElse<TOther extends InteractionHit>(other: InteractionResolver<TOther>): Selection<THit | TOther> {
    return new OrElseSelection<THit | TOther>(this, other)
  }

  within(options: WithinOptions): Selection<THit> {
    return new WithinSelection(this, options)
  }

  nearest(compareTies?: (left: THit, right: THit) => number): Selection<THit> {
    return new NearestSelection(this, compareTies)
  }

  topmost(): Selection<THit> {
    return new TopmostSelection(this)
  }

  withInput(hoverSync: HoverResolver): Selection<THit> {
    return new WithInputSelection(this, hoverSync)
  }
}

class FilterSelection<THit extends InteractionHit> extends Selection<THit> {
  constructor(private readonly parent: InteractionResolver<THit>, private readonly predicate: (hit: THit) => boolean) {
    super(sourcesOf(parent))
  }

  resolve(ctx: InteractionResolveContext): readonly THit[] {
    const hits = ctx.frame.resolve(this.parent, ctx.input)
    ctx.frame.inheritEffectiveInput(this, this.parent, ctx.input)
    return hits.filter(this.predicate)
  }
}

class UnionSelection<THit extends InteractionHit> extends Selection<THit> {

  constructor(
    private readonly left: InteractionResolver<THit>,
    private readonly right: InteractionResolver<THit>
  ) {
    super(mergeSources([left, right]))
  }

  resolve(ctx: InteractionResolveContext): readonly THit[] {
    const left = ctx.frame.resolve(this.left, ctx.input)
    const right = ctx.frame.resolve(this.right, ctx.input)
    ctx.frame.inheritCompatibleEffectiveInput(this, [this.left, this.right], ctx.input)

    const result: THit[] = []
    const positions = new Map<symbol, Map<string, Map<string | number | symbol, number>>>()

    const place = (hit: THit) => {
      const { sourceId, kind, key } = hit.identity

      let byKind = positions.get(sourceId)
      if (!byKind) { byKind = new Map(); positions.set(sourceId, byKind) }

      let byKey = byKind.get(kind)
      if (!byKey) { byKey = new Map(); byKind.set(kind, byKey) }

      const existingIndex = byKey.get(key)
      if (existingIndex === undefined) {
        byKey.set(key, result.length)
        result.push(hit)
      } else {
        result[existingIndex] = hit
      }
    }

    for (const hit of left) place(hit)
    for (const hit of right) place(hit)

    return result
  }
}

class OrElseSelection<THit extends InteractionHit> extends Selection<THit> {

  constructor(
    private readonly left: InteractionResolver<THit>,
    private readonly right: InteractionResolver<THit>
  ) {
    super(mergeSources([left, right]))
  }

  resolve(ctx: InteractionResolveContext): readonly THit[] {
    const left = ctx.frame.resolve(this.left, ctx.input)
    if (left.length > 0) {
      ctx.frame.inheritEffectiveInput(this, this.left, ctx.input)
      return left
    }

    const right = ctx.frame.resolve(this.right, ctx.input)
    ctx.frame.inheritEffectiveInput(this, this.right, ctx.input)
    return right
  }
}

class WithinSelection<THit extends InteractionHit> extends Selection<THit> {

  constructor(
    private readonly parent: InteractionResolver<THit>,
    private readonly options: WithinOptions
  ) {
    super(sourcesOf(parent))
  }

  resolve(ctx: InteractionResolveContext): readonly THit[] {
    const hits = ctx.frame.resolve(this.parent, ctx.input)
    ctx.frame.inheritEffectiveInput(this, this.parent, ctx.input)
    return hits.filter(hit => hit.contains || hit.distance <= this.options.maxDistance)
  }
}

class NearestSelection<THit extends InteractionHit> extends Selection<THit> {

  constructor(
    private readonly parent: InteractionResolver<THit>,
    private readonly compareTies?: (left: THit, right: THit) => number
  ) {
    super(sourcesOf(parent))
  }

  resolve(ctx: InteractionResolveContext): readonly THit[] {
    const hits = ctx.frame.resolve(this.parent, ctx.input)
    ctx.frame.inheritEffectiveInput(this, this.parent, ctx.input)
    if (hits.length === 0) return hits

    let best = hits[0]
    for (let i = 1; i < hits.length; i++) {
      const hit = hits[i]
      if (hit.distance < best.distance ||
        hit.distance === best.distance && (this.compareTies?.(hit, best) ?? 0) <= 0) best = hit
    }

    return [best]
  }
}

class TopmostSelection<THit extends InteractionHit> extends Selection<THit> {

  constructor(private readonly parent: InteractionResolver<THit>) {
    super(sourcesOf(parent))
  }

  resolve(ctx: InteractionResolveContext): readonly THit[] {
    const hits = ctx.frame.resolve(this.parent, ctx.input)
    ctx.frame.inheritEffectiveInput(this, this.parent, ctx.input)
    if (hits.length === 0) return hits

    return [hits[hits.length - 1]]
  }
}

class WithInputSelection<THit extends InteractionHit> extends Selection<THit> {

  private readonly syncedKey: symbol = Symbol('syncedInput')

  constructor(
    private readonly parent: InteractionResolver<THit>,
    private readonly hoverSync: HoverResolver
  ) {
    super(sourcesOf(parent))
  }

  resolve(ctx: InteractionResolveContext): readonly THit[] {
    const local = ctx.frame.input
    if (local.pointer) {
      ctx.frame.recordEffectiveInput(this, ctx.input, local)
      return ctx.frame.resolve(this.parent, local)
    }

    const point = this.hoverSync.resolve(ctx.space)
    if (!point) return []

    const syncedInput: InteractionInput = {
      key: this.syncedKey,
      pointer: { point, isTouch: this.hoverSync.isTouch }
    }

    ctx.frame.recordEffectiveInput(this, ctx.input, syncedInput)
    return ctx.frame.resolve(this.parent, syncedInput)
  }
}
