import './style.scss'

import BaseChart from '../BaseChart'
import { Bounds, BoundsConstraint } from './utils/Bounds'
import { ChartSpace } from './utils/ChartSpace'
import { EventEmitter } from './utils/EventEmitter'
import { Offset4Side, unwrapOffset } from './utils/utils'
import { ChartRenderManager } from '../ChartRenderManager'
import { InteractionFrame } from './interaction/core/InteractionFrame'
import type { InteractionPointer } from './interaction/core/InteractionInput'

type Options = {
  renderBounds?: { minX?: number, maxX?: number, minY?: number, maxY?: number },
  renderBoundsDataPadding?: Offset4Side,
  renderBoundsPxPadding?: Offset4Side,
  renderBoundsDomain?: BoundsConstraint,
  minLayoutSize?: Offset4Side,
  layoutVariant?: 'horizontal' | 'vertical' | 'square',
  root?: HTMLElement
  renderManager?: ChartRenderManager
}

export type Size = { width: number, height: number }
export type Overflow = { top: number, right: number, bottom: number, left: number }

export interface BaseRenderer {
  readonly isEnabled?: boolean
  attach?(root: SVGGElement, chart: UniversalChart): void
  detach?(): void
  didMount?(): void
  didLayout?(space: ChartSpace, full: Size): void
  beforeLayout?(space: ChartSpace, full: Size): void
  afterLayout?(space: ChartSpace, overflow: Overflow, full: Size): void
  render?(space: ChartSpace, overflow: Overflow, full: Size): void
  getRootElement?(): Element
}

export interface SlotRenderer extends BaseRenderer {
  getSize(space: ChartSpace, overflow: Overflow, full: Size): { width: number | null, height: number | null }
}

export interface PlotRenderer extends BaseRenderer {
  getBounds?(constraint?: BoundsConstraint): Bounds
}

export interface DefsRenderer extends BaseRenderer { }

const NAMESPACE = 'http://www.w3.org/2000/svg'

const globalChartRenderManager = new ChartRenderManager(4)

export type AfterRenderEvent = { space: ChartSpace, overflow: Overflow, full: Size }

export class UniversalChart extends BaseChart {

  readonly onSetRenderBounds = new EventEmitter<{ minX?: number | null, maxX?: number | null, minY?: number | null, maxY?: number | null, immediate?: boolean }>()
  readonly onAfterRender = new EventEmitter<AfterRenderEvent>()

  private userDefinedBounds: { minX: number | null, maxX: number | null, minY: number | null, maxY: number | null } | null = null
  private renderBoundsDataPadding = { top: 0, right: 0, bottom: 0, left: 0 }
  private renderBoundsPxPadding = { top: 0, right: 0, bottom: 0, left: 0 }
  private minLayoutSize = { top: 0, right: 0, bottom: 0, left: 0 }

  private chartSpace = new ChartSpace({ x: 0, y: 0, width: 0, height: 0 }, new Bounds(), new Bounds())

  private topRenderers = new Set<SlotRenderer>()
  private rightRenderers = new Set<SlotRenderer>()
  private bottomRenderers = new Set<SlotRenderer>()
  private leftRenderers = new Set<SlotRenderer>()
  private plotRenderers = new Set<PlotRenderer>()
  private allRenderers = new Set<BaseRenderer>()
  private defsRenderers = new Set<BaseRenderer>()
  private renderTargets = [
    this.defsRenderers, this.topRenderers, this.rightRenderers, this.bottomRenderers, this.leftRenderers, this.plotRenderers
  ]

  private layoutCacheKey = ''
  private hierarchyCache = new Map<string, SVGGElement>()

  private defs = document.createElementNS(NAMESPACE, 'defs')

  get space() {
    return this.chartSpace
  }

  constructor(readonly options: Options) {
    super(options.renderManager || globalChartRenderManager)

    this.svg.classList.add('universal-chart-root')
    this.svg.appendChild(this.defs)

    this.setRenderBounds(options.renderBounds)
    this.setRenderBoundsDataPadding(options.renderBoundsDataPadding ?? 0)
    this.setRenderBoundsPxPadding(options.renderBoundsPxPadding ?? 0)
    this.setMinLayoutSize(options.minLayoutSize ?? { horizontal: 0, vertical: 0 })

    if (this.options.root) this.attach(this.options.root)
  }

  dispose() {
    super.dispose()
    for (const renderer of this.allRenderers) renderer.detach?.()
  }

  interactionFrameFromPointer(pointer: InteractionPointer | null): InteractionFrame {
    return new InteractionFrame(this.space, { key: Symbol('input'), pointer })
  }

  interactionFrameFromCursor(cursor: { clientX: number, clientY: number }, isTouch: boolean = false): InteractionFrame {
    const matrix = this.svg.getScreenCTM()
    if (!matrix) throw new Error('Cannot convert cursor coordinates without an SVG screen transform')
    const point = new DOMPoint(cursor.clientX, cursor.clientY).matrixTransform(matrix.inverse())

    return this.interactionFrameFromPointer({
      point: { x: point.x, y: point.y },
      cursor: { offsetX: point.x, offsetY: point.y, clientX: cursor.clientX, clientY: cursor.clientY },
      isTouch,
    })
  }

  addSlot(position: 'top' | 'right' | 'bottom' | 'left', slot: SlotRenderer, path: string | string[] = []) {
    const root = this.getRootFor(Array.isArray(path) ? path : path.split('>'))

    const element = slot.getRootElement?.()
    if (element) root.appendChild(element)

    slot.attach?.(root, this)

    switch (position) {
      case 'top':
        this.topRenderers.add(slot)
        break
      case 'right':
        this.rightRenderers.add(slot)
        break
      case 'bottom':
        this.bottomRenderers.add(slot)
        break
      case 'left':
        this.leftRenderers.add(slot)
        break
    }
    this.allRenderers.add(slot)
    this.layoutDidChange()
    return this
  }

  addPlot(plot: PlotRenderer, path: string | string[] = [], options: { placement?: 'front' | 'back' } = {}) {
    const root = this.getRootFor(Array.isArray(path) ? path : path.split('>'))

    const element = plot.getRootElement?.()
    if (element) root.appendChild(element)

    plot.attach?.(root, this)
    if (element && options.placement === 'back') root.prepend(element)
    this.plotRenderers.add(plot)
    this.allRenderers.add(plot)
    this.layoutDidChange()
    return this
  }

  addDefs(...defs: DefsRenderer[]) {
    for (const def of defs) {
      const element = def.getRootElement?.()
      if (element) this.defs.appendChild(element)

      def.attach?.(this.defs, this)
      this.defsRenderers.add(def)
      this.allRenderers.add(def)
    }

    this.layoutDidChange()
    return this
  }

  removePlot(plot: PlotRenderer) {
    if (this.plotRenderers.delete(plot)) this.detachRenderer(plot)
    return this
  }

  removeSlot(slot: SlotRenderer) {
    let removed = false
    for (const bucket of [this.topRenderers, this.rightRenderers, this.bottomRenderers, this.leftRenderers]) {
      if (bucket.delete(slot)) removed = true
    }

    if (removed) this.detachRenderer(slot)
    return this
  }

  removeDefs(...defs: DefsRenderer[]) {
    for (const def of defs) {
      if (this.defsRenderers.delete(def)) this.detachRenderer(def)
    }
    return this
  }

  private detachRenderer(renderer: BaseRenderer) {
    this.allRenderers.delete(renderer)
    renderer.getRootElement?.()?.remove()
    renderer.detach?.()
    this.layoutDidChange()
  }

  dataDidChange() {
    this.scheduleRender()
  }

  layoutDidChange() {
    this.layoutCacheKey = ''
    this.scheduleRender()
  }

  // Per axis-bound: a number pins it, `undefined` leaves it unchanged, `null` releases
  // it back to auto-fit (recomputed from data on every layout). Passing no object at all
  // releases every axis.
  setRenderBounds(bounds: { minX?: number | null, maxX?: number | null, minY?: number | null, maxY?: number | null } | undefined, immediate: boolean = false) {
    if (!bounds) {
      this.userDefinedBounds = null
      this.dataDidChange()
      if (immediate) this.relayout()
      this.onSetRenderBounds.emit({ minX: null, maxX: null, minY: null, maxY: null, immediate })
      return
    }

    if (!this.userDefinedBounds) this.userDefinedBounds = { minX: null, maxX: null, minY: null, maxY: null }

    let changed = false
    const ud = this.userDefinedBounds

    if (bounds.minX !== undefined && bounds.minX !== ud.minX) {
      ud.minX = bounds.minX
      changed = true
    }
    if (bounds.maxX !== undefined && bounds.maxX !== ud.maxX) {
      ud.maxX = bounds.maxX
      changed = true
    }
    if (bounds.minY !== undefined && bounds.minY !== ud.minY) {
      ud.minY = bounds.minY
      changed = true
    }
    if (bounds.maxY !== undefined && bounds.maxY !== ud.maxY) {
      ud.maxY = bounds.maxY
      changed = true
    }

    if (ud.maxX && Math.abs(ud.maxX) == Infinity) ud.maxX = null
    if (ud.minX && Math.abs(ud.minX) == Infinity) ud.minX = null
    if (ud.maxY && Math.abs(ud.maxY) == Infinity) ud.maxY = null
    if (ud.minY && Math.abs(ud.minY) == Infinity) ud.minY = null

    if (!changed) return

    this.dataDidChange()
    if (immediate) this.relayout()
    this.onSetRenderBounds.emit({ ...ud, immediate })
  }

  setMinLayoutSize(size: Offset4Side) {
    this.minLayoutSize = unwrapOffset(size)
    this.dataDidChange()
  }

  setRenderBoundsDataPadding(padding: Offset4Side) {
    this.renderBoundsDataPadding = unwrapOffset(padding)
    this.dataDidChange()
  }

  setRenderBoundsPxPadding(padding: Offset4Side) {
    this.renderBoundsPxPadding = unwrapOffset(padding)
    this.dataDidChange()
  }

  getSlotRect(slot: 'top' | 'right' | 'bottom' | 'left') {
    const l = this.chartSpace.layout
    const w = this.size.width
    const h = this.size.height
    const bH = h - (l.y + l.height)
    const rW = w - (l.x + l.width)

    switch (this.options.layoutVariant ?? 'horizontal') {
      case 'horizontal': {
        switch (slot) {
          case 'top': return { x: 0, y: 0, width: w, height: l.y }
          case 'bottom': return { x: 0, y: l.y + l.height, width: w, height: bH }
          case 'left': return { x: 0, y: l.y, width: l.x, height: l.height }
          case 'right': return { x: l.x + l.width, y: l.y, width: rW, height: h - l.y - bH }
        }
      }

      case 'vertical': {
        const rW = w - (l.x + l.width)
        switch (slot) {
          case 'top': return { x: l.x, y: 0, width: w - l.x - rW, height: l.y }
          case 'bottom': return { x: l.x, y: l.y + l.height, width: w - l.x - rW, height: bH }
          case 'right': return { x: l.x + l.width, y: 0, width: rW, height: h }
          case 'left': return { x: 0, y: 0, width: l.x, height: h }
        }
      }

      case 'square': {
        switch (slot) {
          case 'top': return { x: l.x, y: 0, width: w - l.x - rW, height: l.y }
          case 'bottom': return { x: l.x, y: l.y + l.height, width: w - l.x - rW, height: bH }
          case 'left': return { x: 0, y: l.y, width: l.x, height: l.height }
          case 'right': return { x: l.x + l.width, y: l.y, width: rW, height: h - l.y - bH }
        }
      }
    }
  }

  protected didMount(): void {
    for (const renderer of this.allRenderers) renderer.didMount?.()
  }

  protected renderImpl(step: number): void {
    if (step == 0) {
      for (const target of this.renderTargets) {
        for (const renderer of target) {
          if (renderer.isEnabled !== false) renderer.beforeLayout?.(this.chartSpace, this.size)
        }
      }
      return
    }

    if (step == 1) {
      this.relayout()
      return
    }

    let overflow = { top: 0, right: 0, bottom: 0, left: 0 }
    switch (this.options.layoutVariant ?? 'horizontal') {
      case 'horizontal':
        overflow = {
          top: 0, bottom: 0,
          right: this.size.width - this.chartSpace.layout.x - this.chartSpace.layout.width,
          left: this.chartSpace.layout.x
        }
        break
      case 'vertical':
        overflow = {
          right: 0, left: 0,
          top: this.chartSpace.layout.y,
          bottom: this.size.height - this.chartSpace.layout.y - this.chartSpace.layout.height
        }
        break
    }

    if (step == 2) {
      for (const target of this.renderTargets) {
        for (const renderer of target) {
          if (renderer.isEnabled !== false) renderer.afterLayout?.(this.chartSpace, overflow, this.size)
        }
      }
    }

    if (step == 3) {
      this.mutateViewBox()
      for (const target of this.renderTargets) {
        for (const renderer of target) {
          if (renderer.isEnabled !== false) renderer.render?.(this.chartSpace, overflow, this.size)
        }
      }

      if (this.onAfterRender.hasListeners) this.onAfterRender.emit({ space: this.chartSpace, overflow, full: this.size })
    }
  }

  relayout() {
    this.chartSpace.dataBounds = this.calculateActualDataBounds()
    this.chartSpace.bounds = this.calculateRenderBounds()
    const layoutInvalidated = this.layoutCacheKey === ''
    const layoutChanged = this.layout()
    if (layoutChanged || layoutInvalidated) {
      for (const renderer of this.allRenderers) {
        if (renderer.isEnabled !== false) renderer.didLayout?.(this.chartSpace, this.size)
      }
    }
    return layoutChanged
  }

  private layout() {
    const userKey = this.userDefinedBounds
      ? `${this.userDefinedBounds.minX ?? 'n'}-${this.userDefinedBounds.maxX ?? 'n'}-${this.userDefinedBounds.minY ?? 'n'}-${this.userDefinedBounds.maxY ?? 'n'}`
      : 'd'
    const key = `${this.size.width}x${this.size.height}-${this.chartSpace.bounds.getHash()}-${userKey}`
    if (key === this.layoutCacheKey) return false
    this.layoutCacheKey = key

    const layout = this.measureLayout(this.chartSpace.bounds)
    if (layoutEquals(this.chartSpace.layout, layout)) return false

    this.chartSpace.layout = layout
    return true
  }

  private measureLayout(bounds: Bounds): ChartSpace['layout'] {
    const full = this.size
    const w = this.size.width
    const h = this.size.height

    const layout = new ChartSpace({ x: 0, y: 0, width: w, height: h }, bounds, this.chartSpace.dataBounds)
    let overflow = { top: 0, right: 0, bottom: 0, left: 0 }
    const process = (renderers: Set<SlotRenderer>, dir: keyof typeof overflow, minSize: number) => {
      let res = minSize
      const prop = dir === 'top' || dir === 'bottom' ? 'height' : 'width'
      for (const slot of renderers) {
        if (slot.isEnabled !== false) res = Math.max(res, slot.getSize(layout, overflow, full)[prop] ?? 0)
      }
      overflow[dir] = res
      return res
    }

    if (this.options.layoutVariant === 'vertical') {
      layout.layout.y = process(this.topRenderers, 'top', this.minLayoutSize.top)
      layout.layout.height = h - layout.layout.y - process(this.bottomRenderers, 'bottom', this.minLayoutSize.bottom)
      layout.layout.x = process(this.leftRenderers, 'left', this.minLayoutSize.left)
      layout.layout.width = w - layout.layout.x - process(this.rightRenderers, 'right', this.minLayoutSize.right)
    } else {
      layout.layout.x = process(this.leftRenderers, 'left', this.minLayoutSize.left)
      layout.layout.width = w - layout.layout.x - process(this.rightRenderers, 'right', this.minLayoutSize.right)
      layout.layout.y = process(this.topRenderers, 'top', this.minLayoutSize.top)
      layout.layout.height = h - layout.layout.y - process(this.bottomRenderers, 'bottom', this.minLayoutSize.bottom)
    }

    return layout.layout
  }

  private calculateRenderBounds() {
    const ud = this.userDefinedBounds
    if (ud && ud.minX !== null && ud.maxX !== null && ud.minY !== null && ud.maxY !== null) {
      return Bounds.fromMinMax(ud.minX, ud.maxX, ud.minY, ud.maxY)
    }

    return this.autoFitBounds({
      minX: ud?.minX ?? undefined,
      maxX: ud?.maxX ?? undefined,
      minY: ud?.minY ?? undefined,
      maxY: ud?.maxY ?? undefined,
    })
  }

  // Fit the data inside the supplied visible range. Interactive controllers use this
  // as the target for an automatically fitted axis while another axis is driven.
  autoFitBounds(constraint: BoundsConstraint): Bounds {
    const hasConstraint = constraint.minX !== undefined || constraint.maxX !== undefined ||
      constraint.minY !== undefined || constraint.maxY !== undefined
    let bounds = hasConstraint ? this.calculateActualDataBounds(constraint) : this.chartSpace.dataBounds.clone()

    if (bounds.isEmpty()) bounds = this.chartSpace.dataBounds.clone()

    // Expand single values only for rendering. Interaction uses the exact data extent.
    if (bounds.minX === bounds.maxX) {
      bounds.minX -= 1
      bounds.maxX += 1
    }
    if (bounds.minY === bounds.maxY) {
      bounds.minY -= 1
      bounds.maxY += 1
    }

    const desired = Bounds.fromMinMax(
      constraint.minX ?? (bounds.minX - this.renderBoundsDataPadding.left),
      constraint.maxX ?? (bounds.maxX + this.renderBoundsDataPadding.right),
      constraint.minY ?? (bounds.minY - this.renderBoundsDataPadding.bottom),
      constraint.maxY ?? (bounds.maxY + this.renderBoundsDataPadding.top),
    )

    this.constrainToDomain(desired, constraint)
    if (bounds.isEmpty() || this.size.width <= 0 || this.size.height <= 0) return desired

    const padding = this.renderBoundsPxPadding
    if (!padding.top && !padding.right && !padding.bottom && !padding.left) return desired

    // Measure from this frame's desired bounds. Pixel padding is a single conversion
    // through that ChartSpace; slot sizes that depend on the padded bounds should use
    // data padding instead to avoid feeding the result back into its own scale.
    const space = new ChartSpace(this.measureLayout(desired), desired, this.chartSpace.dataBounds)
    const fitted = space.withPixelPadding(padding, constraint)
    const domain = this.options.renderBoundsDomain
    if (domain) {
      const fixed: BoundsConstraint = { ...constraint }
      if (fixed.minX === undefined && domain.minX !== undefined && fitted.minX < domain.minX && fitted.maxX > domain.minX) fixed.minX = domain.minX
      if (fixed.maxX === undefined && domain.maxX !== undefined && fitted.maxX > domain.maxX && fitted.minX < domain.maxX) fixed.maxX = domain.maxX
      if (fixed.minY === undefined && domain.minY !== undefined && fitted.minY < domain.minY && fitted.maxY > domain.minY) fixed.minY = domain.minY
      if (fixed.maxY === undefined && domain.maxY !== undefined && fitted.maxY > domain.maxY && fitted.minY < domain.maxY) fixed.maxY = domain.maxY
      if (fixed.minX !== constraint.minX || fixed.maxX !== constraint.maxX ||
        fixed.minY !== constraint.minY || fixed.maxY !== constraint.maxY) {
        const limited = space.withPixelPadding(padding, fixed)
        this.constrainToDomain(limited, constraint)
        return limited
      }
    }

    return fitted
  }

  private constrainToDomain(bounds: Bounds, fixed: BoundsConstraint) {
    const domain = this.options.renderBoundsDomain
    if (!domain) return

    const minX = fixed.minX === undefined ? Math.max(bounds.minX, domain.minX ?? -Infinity) : bounds.minX
    const maxX = fixed.maxX === undefined ? Math.min(bounds.maxX, domain.maxX ?? Infinity) : bounds.maxX
    const minY = fixed.minY === undefined ? Math.max(bounds.minY, domain.minY ?? -Infinity) : bounds.minY
    const maxY = fixed.maxY === undefined ? Math.min(bounds.maxY, domain.maxY ?? Infinity) : bounds.maxY
    if (minX < maxX) bounds.patch({ minX, maxX })
    if (minY < maxY) bounds.patch({ minY, maxY })
  }

  private calculateActualDataBounds(constraint?: BoundsConstraint) {
    const bounds = new Bounds()
    for (const plot of this.plotRenderers) {
      if (plot.isEnabled !== false && plot.getBounds) bounds.extend(plot.getBounds(constraint))
    }

    return bounds
  }

  private getRootFor(path: string[]) {
    if (path.length === 0) return this.svg

    const key = path.join('/')
    if (this.hierarchyCache.has(key)) return this.hierarchyCache.get(key)!

    let currentRoot = this.svg as SVGGElement
    for (const part of path) {
      let nextRoot = currentRoot.querySelector<SVGGElement>(`:scope > g.${part}`)
      if (!nextRoot) {
        nextRoot = document.createElementNS(NAMESPACE, 'g')
        nextRoot.classList.add(...part.split('.'))
        currentRoot.appendChild(nextRoot)
      }
      currentRoot = nextRoot
    }

    this.hierarchyCache.set(key, currentRoot)
    return currentRoot
  }

}

function layoutEquals(a: ChartSpace['layout'], b: ChartSpace['layout']) {
  return a.x === b.x &&
    a.y === b.y &&
    a.width === b.width &&
    a.height === b.height
}
