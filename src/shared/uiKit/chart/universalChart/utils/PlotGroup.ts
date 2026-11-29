import { BaseChartRenderer } from '../BaseChartRenderer'
import { Overflow, PlotRenderer } from '../UniversalChart'
import { Bounds, BoundsConstraint } from './Bounds'
import { ChartSpace } from './ChartSpace'
import { ChartClip } from '../defs/ChartClip'
import { ChartMask } from '../defs/ChartMask'


const NAMESPACE = 'http://www.w3.org/2000/svg'
export class PlotGroup extends BaseChartRenderer implements PlotRenderer {
  protected plots = new Map<PlotRenderer, SVGGElement>()
  protected hierarchyCache = new Map<string, SVGGElement>()
  constructor(readonly classes: string[] = []) {
    super(document.createElementNS(NAMESPACE, 'g'))
    this.root.classList.add('plot-group', ...classes)
  }

  clipBy(clip: ChartClip) {
    clip.clip(this.root)
    return this
  }

  maskBy(mask: ChartMask) {
    mask.mask(this.root)
    return this
  }

  addPlot(plot: PlotRenderer, path: string[] = []) {
    const root = this.getRootFor(path)

    const element = plot.getRootElement?.()
    if (element) root.appendChild(element)

    this.plots.set(plot, root)
    this.attachChild(plot, root)
    this.chart?.dataDidChange()
    return this
  }

  removePlot(plot: PlotRenderer) {
    if (!this.plots.delete(plot)) return this

    plot.getRootElement?.()?.remove()
    plot.detach?.()
    this.chart?.dataDidChange()
    return this
  }

  getBounds?(constraint?: BoundsConstraint): Bounds {
    const bounds = new Bounds()
    for (const plot of this.plots.keys()) {
      if (plot.isEnabled !== false && plot.getBounds) bounds.extend(plot.getBounds(constraint))
    }
    return bounds
  }

  protected get childRenderers() {
    return this.plots
  }

  render(space: ChartSpace, overflow: Overflow, full: { width: number, height: number }): void {
    for (const plot of this.plots.keys()) {
      if (plot.isEnabled !== false) plot.render?.(space, overflow, full)
    }
  }

  private getRootFor(path: string[]) {
    if (path.length === 0) return this.root
    const key = path.join('/')
    if (this.hierarchyCache.has(key)) return this.hierarchyCache.get(key)!

    let currentRoot = this.root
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
