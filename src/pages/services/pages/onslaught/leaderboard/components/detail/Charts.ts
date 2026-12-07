import { ChartClip } from '@/shared/uiKit/chart/universalChart/defs/ChartClip'
import { ChartGradient } from '@/shared/uiKit/chart/universalChart/defs/ChartGradient'
import { ChartMask } from '@/shared/uiKit/chart/universalChart/defs/ChartMask'
import { AutoLabels, Options as LabelsOptions, TickSource } from '@/shared/uiKit/chart/universalChart/labels/autoLabels/AutoLabels'
import { labelCandidates } from '@/shared/uiKit/chart/universalChart/labels/autoLabels/generators/labelCandidates'
import { ChartTooltip, TooltipCtx } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/chartTooltip/ChartTooltip'
import { VerticalLine } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/lines/VerticalLine'
import { MarkerOverlay } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/markerOverlay/MarkerOverlay'
import { InteractionController } from '@/shared/uiKit/chart/universalChart/interaction/composable/InteractionController'
import { AutoLine } from '@/shared/uiKit/chart/universalChart/plot/line/autoLine/AutoLine'
import { AutoLineArea } from '@/shared/uiKit/chart/universalChart/plot/line/autoLine/AutoLineArea'
import { LinePointHit } from '@/shared/uiKit/chart/universalChart/plot/line/autoLine/AutoLineInteractionSource'
import { TicksByLabels } from '@/shared/uiKit/chart/universalChart/ticks/TicksByLabels'
import { UniversalChart } from '@/shared/uiKit/chart/universalChart/UniversalChart'
import { Point } from '@/shared/uiKit/chart/universalChart/utils/Point'
import { PlotGroup } from '@/shared/uiKit/chart/universalChart/utils/PlotGroup'
import { ref } from 'vue'
import { RectangleArea } from '@/shared/uiKit/chart/universalChart/plot/area/RectangleArea'
import { ChartRawPattern } from '@/shared/uiKit/chart/universalChart/defs/ChartRawPattern'
import { ZoomChartComponent } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/zoomChartComponent/ZoomChartComponent'
import { globalChartRenderManagerSteps4 } from '@/shared/ui/chart/VueChartRenderManager'
import { HoverSynchronizer } from '@/shared/uiKit/chart/universalChart/interaction/composable/sync/HoverSynchronizer'
import { BoundsSynchronizer } from '@/shared/uiKit/chart/universalChart/interaction/composable/sync/BoundsSynchronizer'
import { CallbackComponent } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/callback/CallbackComponent'
import { InteractionPresentation, spring } from '@/shared/uiKit/chart/universalChart/interaction/composable/presentation/InteractionPresentation'


const MINUTE = 1 * 60
const HOUR = MINUTE * 60
const DAY = HOUR * 24
const WEEK = DAY * 7

export type OnslaughtChartHit = LinePointHit<Point>

class BaseChart extends UniversalChart {
  tooltipCtx = ref<TooltipCtx<OnslaughtChartHit> | null>(null)

  private readonly line: AutoLine
  private readonly minMaxArea: AutoLineArea
  private readonly interactionController: InteractionController
  private readonly restrictionArea: RectangleArea
  private readonly labelsX: AutoLabels
  private readonly seasonWeeks: number
  private readonly maxX: number

  public readonly callback = new CallbackComponent()

  constructor(protected seasonInterval: { start: Date, end: Date }, sync: { hover: HoverSynchronizer, bounds: BoundsSynchronizer }) {
    super({ layoutVariant: 'vertical', renderManager: globalChartRenderManagerSteps4 })

    const start = Math.floor(seasonInterval.start.getTime() / 1000)
    const end = Math.floor(seasonInterval.end.getTime() / 1000)
    const delta = end - start
    this.seasonWeeks = Math.ceil(delta / WEEK)
    this.maxX = Math.max(this.seasonWeeks * WEEK, delta + HOUR)

    const clipMain = new ChartClip('center', { top: -1, bottom: -1 })
    const clipLeft = new ChartClip('left')
    const clipBottom = new ChartClip('bottom')
    const maskMain = new ChartMask('center', { top: -1, bottom: -1 })

    this.labelsX = new AutoLabels('horizontal', this.getXLabelsOptions()).clipBy(clipBottom)
    const labelsY = new AutoLabels('vertical', this.getYLabelsOptions()).clipBy(clipLeft)

    const gradient = new ChartGradient({ classes: 'blue-gradient' })
    this.line = new AutoLine({ classes: 'main-line', area: gradient, smoothingMethod: 'monotone' })
    this.minMaxArea = new AutoLineArea({ classes: 'minmax-area', smoothingMethod: 'monotone' })
    this.minMaxArea.isEnabled = false

    const pattern = new ChartRawPattern()
      .setContent('<path d="M-1,1 l2,-2 M0,4 l4,-4 M3,5 l2,-2" class="diagonal-fill-pattern" />',
        { width: 4, height: 4 })
      .addAttribute('patternTransform', 'scale(1.5)')

    this.restrictionArea = new RectangleArea('restriction-area', { layoutLimited: true, padding: { right: 0.5 } }).fillByPattern(pattern)

    const plotRoot = new PlotGroup()
      .addPlot(this.minMaxArea)
      .addPlot(this.line)
      .addPlot(this.restrictionArea)
      .maskBy(maskMain)
      .clipBy(clipMain)

    const zoom = new ZoomChartComponent({
      chart: this,
      zoom: true,
      panDirection: 'horizontal',
      autoFitFollow: true,
      boundsSync: sync.bounds,
      limits: {
        minX: 0,
        maxX: this.maxX,
        maxDeltaX: this.maxX,
        minDeltaX: 60 * 60 * 12,
        elastic: true
      },
    })

    const syncedPoints = this.line.interaction.nearestByAxis('horizontal').withInput(sync.hover)
    const presentation = new InteractionPresentation({ motion: spring({ response: 0.08 }) })
    const axisBinding = presentation.axis(syncedPoints, 'horizontal', { navigation: zoom })

    this.interactionController = new InteractionController()
      .addComponent(zoom)
      .addComponent(presentation)
      .addComponent(new VerticalLine({
        offset: { end: 0.5, start: -5 },
        binding: axisBinding,
      }))
      .addComponent(new MarkerOverlay({
        classes: 'markers',
        markerClasses: 'hover-marker',
        size: 4,
        maskSize: 6,
        targetMasks: [maskMain.root],
        binding: axisBinding.along(this.line.interaction.alongAxis('horizontal')),
      }))
      .addComponent(new ChartTooltip({
        selection: syncedPoints,
        binding: axisBinding.pivot('avg'),
        cursorBinding: presentation.animate(syncedPoints.cursor()),
        onHide: () => this.tooltipCtx.value = null,
        onPositionChange: ctx => this.tooltipCtx.value = ctx,
      }))
      .addComponent(sync.hover)
      .addComponent(this.callback)

    this
      .addPlot(new TicksByLabels(labelsY), 'ticks')
      .addPlot(new TicksByLabels(this.labelsX, { classes: 'time-grid' }), 'ticks')
      .addPlot(plotRoot, 'plot')
      .addSlot('bottom', this.labelsX, 'labels')
      .addSlot('left', labelsY, 'labels')
      .addPlot(this.interactionController)
      .addDefs(gradient, clipMain, clipLeft, clipBottom, maskMain, pattern)

    this.recalculateRestrictionArea()
    this.setRenderBounds({ minX: 0, maxX: this.maxX })
    this.setMinLayoutSize({ right: 5, top: 5 })
  }

  setPoints(points: (Point | null)[]) {
    this.line.setPoints(points)
    this.recalculateRestrictionArea()
    return this
  }

  get points(): readonly (Point | null)[] {
    return this.line.interaction.points
  }

  setMinMaxPoints(max: (Point | null)[], min: (Point | null)[]) {
    this.minMaxArea.setPoints(max, min)
    return this
  }

  setMinMaxVisible(visible: boolean) {
    this.minMaxArea.isEnabled = visible
    return this
  }

  setViewInterval(interval: { start: Date, end: Date } | null) {
    if (!interval) {
      this.setRenderBounds({ minX: 0, maxX: this.maxX })
      return
    }

    const seasonStart = this.seasonInterval.start.getTime()
    this.setRenderBounds({
      minX: (interval.start.getTime() - seasonStart) / 1000,
      maxX: (interval.end.getTime() - seasonStart) / 1000,
    })
  }

  protected recalculateRestrictionArea() {
    const start = Math.floor(this.seasonInterval.start.getTime() / 1000)
    const end = Math.floor(this.seasonInterval.end.getTime() / 1000)
    const duration = end - start

    if (this.maxX > duration) {
      this.restrictionArea.setPoints(
        { x: Math.max(duration, this.line.getBounds().maxX), y: -Infinity },
        { x: this.maxX, y: Infinity })
    }
  }

  protected getXLabelsOptions(): LabelsOptions {
    const duration = Math.floor(this.seasonInterval.end.getTime() / 1000) - Math.floor(this.seasonInterval.start.getTime() / 1000)
    const hourTicks: TickSource = { source: { step: HOUR }, minPixelSpacing: 6, classes: 'hour-ticks', to: duration }
    const dayTicks: TickSource = { source: { step: DAY }, minPixelSpacing: 5, classes: 'day-ticks', to: duration }
    const dayLabels: TickSource = { source: 'labels', classes: 'day-ticks' }
    const weekLabels: TickSource = { source: 'labels', classes: 'week-ticks' }

    const weekRange = (v: number) => {
      const week = 1 + v / WEEK
      return week < this.seasonWeeks ? `${week} – ${week + 1}` : `${week}`
    }

    const steps = [
      [DAY, (v: number) => `${1 + v / DAY} день`, [dayLabels, hourTicks]],
      [DAY, (v: number) => `${1 + v / DAY}`, [dayLabels, hourTicks]],
      [WEEK, (v: number) => `${1 + v / WEEK} неделя`, [weekLabels, dayTicks, hourTicks]],
      [WEEK, (v: number) => `${1 + v / WEEK} нед.`, [weekLabels, dayTicks, hourTicks]],
      [WEEK, (v: number) => `${1 + v / WEEK} н.`, [weekLabels, dayTicks, hourTicks]],
      [2 * WEEK, (v: number) => `${weekRange(v)} нед.`, [weekLabels, dayTicks]],
      [2 * WEEK, weekRange, [weekLabels, dayTicks]],
      [2 * WEEK, (v: number) => `${1 + v / WEEK}`, [weekLabels, dayTicks]],
    ] as [step: number, labelForValue: (v: number) => string, ticks: TickSource[]][]

    return {
      padding: 10,
      labelOffset: 5,
      values: labelCandidates({
        step: steps.map(([step, labelForValue, ticks]) => ({ step, labelForValue, ticks }))
      }),
      strategy: { type: 'interval', fit: true, offset: 3 },
      from: 0,
      to: this.seasonWeeks * WEEK,
    }
  }

  protected getYLabelsOptions(): LabelsOptions {
    return {
      labelForValue: v => `${v}`,
      padding: {
        clip: 10,
        flow: 5,
      },
      labelOffset: 5,
      values: [
        ...labelCandidates({
          step: [1, 2, 5, 10, 25, 50, 100, 200, 250, 500],
          offset: 0,
        }),
      ],
      strategy: 'classic-flow',
    }
  }
}


export class ScoreChart extends BaseChart {

  constructor(seasonInterval: { start: Date, end: Date }, sync: { hover: HoverSynchronizer, bounds: BoundsSynchronizer }) {
    super(seasonInterval, sync)
  }
}


export class BattlesChart extends BaseChart {

  constructor(seasonInterval: { start: Date, end: Date }, sync: { hover: HoverSynchronizer, bounds: BoundsSynchronizer }) {
    super(seasonInterval, sync)
  }
}
