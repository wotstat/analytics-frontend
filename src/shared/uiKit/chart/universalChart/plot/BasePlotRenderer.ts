import { UniversalChart, Overflow, PlotRenderer, Size } from '../UniversalChart'
import { BaseChartRenderer } from '../BaseChartRenderer'
import { ChartClip } from '../defs/ChartClip'
import { ChartMask } from '../defs/ChartMask'
import { ChartShadowFilter } from '../defs/ChartShadowFilter'
import { Bounds, BoundsConstraint } from '../utils/Bounds'
import { ChartSpace } from '../utils/ChartSpace'
import { addClasses, Classes } from '../utils/utils'

export class BasePlotRenderer extends BaseChartRenderer implements PlotRenderer {
  readonly affectsBounds: boolean

  private isDirty = true
  private spaceCache = ''

  constructor(classes: Classes = [], options: { affectsBounds?: boolean } = {}) {
    super(document.createElementNS('http://www.w3.org/2000/svg', 'g'))
    addClasses(this.root, classes)
    this.affectsBounds = options.affectsBounds ?? false
  }

  protected onAttach(root: SVGGElement, chart: UniversalChart): void {
    this.isDirty = true
  }

  getBounds(constraint?: BoundsConstraint): Bounds {
    if (!this.affectsBounds) return new Bounds()
    return this.calculateBounds(constraint)
  }

  clipBy(clip: ChartClip) {
    clip.clip(this.root)
    return this
  }

  maskBy(mask: ChartMask) {
    mask.mask(this.root)
    return this
  }

  filterBy(filter: ChartShadowFilter) {
    filter.apply(this.root)
    return this
  }

  protected requestRender() {
    this.isDirty = true
    if (this.isActive) this.chart?.dataDidChange()
  }

  render(space: ChartSpace, overflow: Overflow, full: Size): void {
    const spaceHash = space.getHash()
    if (!this.isDirty && this.spaceCache == spaceHash) return
    this.isDirty = false
    this.spaceCache = spaceHash

    this.renderImpl(space, overflow, full)
  }

  protected renderImpl(space: ChartSpace, overflow: Overflow, full: Size): void { }
  protected calculateBounds(constraint?: BoundsConstraint): Bounds { return new Bounds() }
}
