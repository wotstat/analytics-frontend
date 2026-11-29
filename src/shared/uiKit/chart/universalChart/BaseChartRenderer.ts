import type { BaseRenderer, UniversalChart } from './UniversalChart'

export abstract class BaseChartRenderer<ElementType extends Element = SVGGElement> implements BaseRenderer {
  protected chart: UniversalChart | null = null

  private enabled = true
  private active = false
  private parent?: BaseChartRenderer<Element>

  constructor(public readonly root: ElementType) { }

  get isEnabled() {
    return this.enabled
  }

  set isEnabled(enabled: boolean) {
    if (this.enabled === enabled) return
    this.enabled = enabled
    this.root.toggleAttribute('data-chart-renderer-disabled', !enabled)
    this.updateActive()
    this.chart?.layoutDidChange()
  }

  protected get isActive() {
    return this.active
  }

  getRootElement(): Element {
    return this.root
  }

  attach(root: SVGGElement, chart: UniversalChart): void {
    this.chart = chart
    if (this.root.parentNode !== root) root.appendChild(this.root)
    this.onAttach(root, chart)
    for (const [child, childRoot] of this.childRenderers) this.attachChild(child, childRoot)
    this.updateActive()
  }

  detach(): void {
    this.setActive(false)
    for (const [child] of this.childRenderers) child.detach?.()
    this.onDetach()
    this.parent = undefined
    this.chart = null
  }

  protected attachChild(child: BaseRenderer, root: SVGGElement): void {
    if (!this.chart) return
    if (child instanceof BaseChartRenderer) child.parent = this
    child.attach?.(root, this.chart)
  }

  private updateActive() {
    this.setActive(this.chart !== null && this.enabled && (this.parent?.active ?? true))
  }

  private setActive(active: boolean) {
    if (this.active === active) return
    this.active = active
    if (active) this.onEnable()
    for (const [child] of this.childRenderers) {
      if (child instanceof BaseChartRenderer) child.updateActive()
    }
    if (!active) this.onDisable()
  }

  protected get childRenderers(): Iterable<readonly [BaseRenderer, SVGGElement]> { return [] }

  protected onAttach(root: SVGGElement, chart: UniversalChart): void { }
  protected onDetach(): void { }

  // The renderer is active while attached and enabled together with its parent.
  protected onEnable(): void { }
  protected onDisable(): void { }
}
