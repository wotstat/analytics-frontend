import { computed, shallowRef } from 'vue'
import { globalChartRenderManagerSteps4 } from '@/shared/ui/chart/VueChartRenderManager'
import { ChartClip } from '@/shared/uiKit/chart/universalChart/defs/ChartClip'
import { ChartTooltip, type TooltipCtx } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/chartTooltip/ChartTooltip'
import { VerticalLine } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/lines/VerticalLine'
import { MarkerOverlay } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/markerOverlay/MarkerOverlay'
import { VerticalRangeMarkerOverlay } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/verticalRangeMarkerOverlay/VerticalRangeMarkerOverlay'
import { ZoomChartComponent } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/zoomChartComponent/ZoomChartComponent'
import { Highlight } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/highlight/Highlight'
import type { HighlightSynchronizer } from '@/shared/uiKit/chart/universalChart/interaction/composable/sync/HighlightSynchronizer'
import { InteractionController, type InteractionComponent } from '@/shared/uiKit/chart/universalChart/interaction/composable/InteractionController'
import { CallbackComponent } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/callback/CallbackComponent'
import { InteractionPresentation, spring } from '@/shared/uiKit/chart/universalChart/interaction/composable/presentation/InteractionPresentation'
import { createInteractionBinding } from '@/shared/uiKit/chart/universalChart/interaction/core/InteractionBinding'
import type { InteractionResolver } from '@/shared/uiKit/chart/universalChart/interaction/core/InteractionResolver'
import type { Selection } from '@/shared/uiKit/chart/universalChart/interaction/core/Selection'
import { sectionRanges } from '@/shared/uiKit/chart/universalChart/interaction/core/utils/sectionRanges'
import type { ClickInteractionEvent } from '@/shared/uiKit/chart/universalChart/interaction/baseInteractionController/BaseInteractionController'
import { AutoLabels, type Options as LabelsOptions } from '@/shared/uiKit/chart/universalChart/labels/autoLabels/AutoLabels'
import { labelCandidates } from '@/shared/uiKit/chart/universalChart/labels/autoLabels/generators/labelCandidates'
import { AutoLine } from '@/shared/uiKit/chart/universalChart/plot/line/autoLine/AutoLine'
import { AutoLineArea } from '@/shared/uiKit/chart/universalChart/plot/line/autoLine/AutoLineArea'
import { AutoLineInteraction, type LinePointHit } from '@/shared/uiKit/chart/universalChart/plot/line/autoLine/AutoLineInteractionSource'
import { TicksByLabels } from '@/shared/uiKit/chart/universalChart/ticks/TicksByLabels'
import { UniversalChart } from '@/shared/uiKit/chart/universalChart/UniversalChart'
import type { Bounds } from '@/shared/uiKit/chart/universalChart/utils/Bounds'
import { PlotGroup } from '@/shared/uiKit/chart/universalChart/utils/PlotGroup'
import { EventEmitter } from '@/shared/uiKit/chart/universalChart/utils/EventEmitter'
import { timeLabels } from '../utils/timeLabels'
import { timeSeriesNoiseScore } from '../utils/timeSeriesNoise'
import type { TimeSeries, TimeSeriesPoint, TimeSeriesStep, TimeSeriesValueFormat, TimeSeriesZoomLimits } from './timeSeries'
import { ChartMask } from '@/shared/uiKit/chart/universalChart/defs/ChartMask'

export type TimeSeriesHit<T extends TimeSeriesPoint = TimeSeriesPoint> = LinePointHit<T>

export class TimeSeriesChart<T extends TimeSeriesPoint = TimeSeriesPoint> extends UniversalChart {
  readonly tooltipCtx = shallowRef<TooltipCtx<TimeSeriesHit<T>> | null>(null)
  readonly onSeriesClick = new EventEmitter<{ tag: string, event: ClickInteractionEvent }>()

  private readonly seriesData = shallowRef<readonly TimeSeries<T>[]>([])
  private readonly noiseFrame = shallowRef<{ series: readonly TimeSeries<T>[], bounds: Bounds } | null>(null)
  readonly noiseScore = computed(() => {
    const frame = this.noiseFrame.value
    return frame ? timeSeriesNoiseScore(frame.series, frame.bounds) : null
  })
  private readonly seriesState = new Map<string, {
    plot: AutoLine<T> | AutoLineArea<T>
    className: string
    points: readonly (T | null)[]
    area?: TimeSeries<T>['area']
  }>()
  private enabledSeriesTags: ReadonlySet<string> | null = null
  private readonly plot = new PlotGroup()

  private readonly interaction = new InteractionController()
  private interactionComponents: InteractionComponent[] = []
  private markerOverlays: (MarkerOverlay<TimeSeriesHit<T>> | VerticalRangeMarkerOverlay<TimeSeriesHit<T>>)[] = []

  private readonly mask = new ChartMask('center', { top: -4, bottom: -4 })
  private nextSeriesClass = 0
  private seriesColors = new Map<string, string | undefined>()

  private readonly labelsX: AutoLabels
  private readonly labelsY: AutoLabels
  private readonly zoom: ZoomChartComponent
  private timeAxis: TimeSeriesStep | 'auto' = 'auto'

  constructor(
    private readonly highlightSync?: HighlightSynchronizer,
    private readonly chartOptions: {
      areaHoverDebounce?: number
      smoothingMethod?: AutoLine['options']['smoothingMethod']
    } = {},
  ) {
    super({
      layoutVariant: 'vertical',
      renderManager: globalChartRenderManagerSteps4,
      renderBoundsPxPadding: { top: 12, bottom: 12 },
      minLayoutSize: { top: 8, right: 8 },
    })

    const clip = new ChartClip('center', { top: -4, bottom: -4 })
    const mask = this.mask
    const clipLeft = new ChartClip('left')
    const clipBottom = new ChartClip('bottom')

    this.labelsX = new AutoLabels('horizontal', timeLabels()).clipBy(clipBottom)
    this.labelsY = new AutoLabels('vertical', this.yLabels({ formatValue: value => value.toLocaleString('ru-RU') })).clipBy(clipLeft)

    this.zoom = new ZoomChartComponent({ chart: this, zoom: true, panDirection: 'horizontal' })
    this.interaction.addComponent(this.zoom)
    this.plot.clipBy(clip).maskBy(mask)

    this
      .addPlot(new TicksByLabels(this.labelsY), 'grid')
      .addPlot(new TicksByLabels(this.labelsX, { classes: 'time-grid' }), 'grid')
      .addPlot(this.plot, 'plot')
      .addSlot('bottom', this.labelsX, 'labels')
      .addSlot('left', this.labelsY, 'labels')
      .addPlot(this.interaction)
      .addDefs(clip, clipLeft, clipBottom, mask)

    this.onAfterRender.on(({ space: { bounds, layout } }) => {
      if (bounds.isEmpty() || layout.width <= 0 || layout.height <= 0) {
        this.noiseFrame.value = null
        return
      }
      const previous = this.noiseFrame.value
      const series = this.series
      if (previous?.series !== series || !previous.bounds.isEqualTo(bounds)) this.noiseFrame.value = { series, bounds }
    })
  }

  setZoomLimits(limits?: TimeSeriesZoomLimits) {
    this.zoom.updateOptions({ chart: this, zoom: true, panDirection: 'horizontal', limits })
  }

  setValueFormat(format: TimeSeriesValueFormat) {
    this.labelsY.updateOptions(this.yLabels(format))
  }

  setTimeAxis(mode: TimeSeriesStep | 'auto' = 'auto') {
    if (this.timeAxis === mode) return
    this.labelsX.updateOptions(timeLabels(mode))
    this.timeAxis = mode
  }

  setSeriesColors(series: readonly { tag: string, color?: string }[]) {
    this.seriesColors = new Map(series.map(item => [item.tag, item.color]))
    for (const [tag, state] of this.seriesState) state.plot.setColor(this.seriesColors.get(tag))
    for (const overlay of this.markerOverlays) overlay.refreshColors()
  }

  get series(): readonly TimeSeries<T>[] { return this.seriesData.value }

  setEnabledSeries(tags: Iterable<string>) {
    const enabled = new Set(tags)
    this.enabledSeriesTags = enabled
    const series = this.series
    if (series.every(item => (item.enabled !== false) === enabled.has(item.tag))) return

    this.tooltipCtx.value = null
    for (const [tag, { plot }] of this.seriesState) plot.isEnabled = enabled.has(tag)
    this.seriesData.value = series.map(item => ({ ...item, enabled: enabled.has(item.tag) }))
  }

  setSeries(data: readonly TimeSeries<T>[]) {
    this.tooltipCtx.value = null

    const enabledTags = this.enabledSeriesTags
    const series = enabledTags ? data.map(item => ({ ...item, enabled: enabledTags.has(item.tag) })) : data
    const seriesByTag = new Map(series.map(item => [item.tag, item]))
    let changed = false

    for (const [tag, state] of this.seriesState) {
      const item = seriesByTag.get(tag)
      if (item && (item.area !== undefined) === (state.plot instanceof AutoLineArea)) continue

      this.plot.removePlot(state.plot)
      this.seriesState.delete(tag)
      changed = true
    }

    for (const item of series) {
      let state = this.seriesState.get(item.tag)
      if (!state) {
        const className = `time-series-series-${this.nextSeriesClass++}`
        const options = {
          interactionTag: item.tag,
          color: this.seriesColors.get(item.tag),
          smoothingMethod: this.chartOptions.smoothingMethod,
        }
        const plot = (() => {
          if (item.area) return new AutoLineArea<T>({ ...options, classes: ['time-series-area', className], lines: 'inside' })
          return new AutoLine<T>({ ...options, classes: ['time-series-line', className] })
        })()

        plot.isEnabled = item.enabled !== false
        state = { plot, className, points: [] }
        this.seriesState.set(item.tag, state)
        this.plot.addPlot(plot)
        changed = true
      }

      state.plot.isEnabled = item.enabled !== false
      if (state.points === item.points && state.area === item.area) continue

      const points = [...item.points]
      if (state.plot instanceof AutoLineArea) state.plot.setPoints(points, [...(item.area ?? [])])
      else state.plot.setPoints(points)
      state.points = item.points
      state.area = item.area
    }

    if (changed) this.updateInteractions()
    this.seriesData.value = series
  }

  private updateInteractions() {
    for (const component of this.interactionComponents) this.interaction.removeComponent(component)
    this.interactionComponents = []
    this.markerOverlays = []

    const plots = [...this.seriesState.values()].map(state => state.plot)
    if (!plots.length) return

    const interactions = AutoLineInteraction.union(...plots)
    const selection = interactions.nearestByAxis('horizontal')

    const presentation = new InteractionPresentation({ motion: spring({ response: 0.08 }) })
    const axisBinding = presentation.axis(selection, 'horizontal', { navigation: this.zoom })

    const areas = plots.filter(plot => plot instanceof AutoLineArea)
    const lines = AutoLineInteraction.union(...plots.filter(plot => plot instanceof AutoLine))
    const plotHits = areas.reduce<Selection>(
      (hits, area) => hits.union(area.interaction.contains()),
      lines.nearStroke({ maxDistance: 8 }),
    )
    const plotSelection = plotHits.nearest((left, right) => {
      const [leftTop, leftBottom] = left.geometry.yRange
      const [rightTop, rightBottom] = right.geometry.yRange
      return (leftBottom - leftTop) - (rightBottom - rightTop)
    })

    const areaRoots = new Set(areas.map(plot => plot.getRootElement()))
    const areaSources = areas.map(plot => plot.interaction)
    const areaSourceIds = new Set(areaSources.map(source => source.id))
    const markerBinding = axisBinding.along(interactions.alongAxis('horizontal'))
    const markerOptions = {
      size: 4,
      maskSize: 6,
      markerClasses: 'time-series-hover-marker',
      classesForHit: ({ interactionTag }: TimeSeriesHit<T>) =>
        typeof interactionTag === 'string' ? this.seriesState.get(interactionTag)?.className ?? [] : [],
      colorForHit: ({ interactionTag }: TimeSeriesHit<T>) =>
        typeof interactionTag === 'string' ? this.seriesColors.get(interactionTag) : undefined,
      targetMasks: [this.mask.root],
    }

    const rangeMarkers = (() => {
      if (!areaSources.length) return null
      const sections = sectionRanges(markerBinding, areaSources, 'horizontal')

      return new VerticalRangeMarkerOverlay({
        ...markerOptions,
        binding: createInteractionBinding(frame => {
          const { space } = frame
          const { y, height } = space.layout
          return sections.read(frame).flatMap(({ range, ...section }) => {
            const top = Math.max(range[0], y - 4)
            const bottom = Math.min(range[1], y + height)
            return top <= bottom ? [{ ...section, range: [top, bottom] as const }] : []
          })
        }),
      })
    })()

    if (rangeMarkers) this.markerOverlays.push(rangeMarkers)
    if (areaRoots.size < plots.length) {
      const binding = rangeMarkers
        ? createInteractionBinding(frame => markerBinding.read(frame).filter(({ hit }) => !areaSourceIds.has(hit.sourceId)))
        : markerBinding
      this.markerOverlays.push(new MarkerOverlay({ ...markerOptions, binding }))
    }

    const hoverSelection = ((): InteractionResolver => {
      if (!rangeMarkers) return plotSelection
      return {
        interactionSources: plotSelection.interactionSources,
        resolve: ({ frame, input }) => {
          if (!input.pointer) return []

          const hit = rangeMarkers.hitAt(input.pointer.point, frame)
          const tag = hit?.interactionTag
          if (hit && typeof tag === 'string') {
            const targets = this.seriesState.get(tag)?.plot.interaction.getTargets(tag)
            if (targets?.length) return [{ ...hit, targets }]
          }

          return frame.resolve(plotSelection, input)
        },
      }
    })()

    const callbacks = new CallbackComponent()
    callbacks.on('click', event => {
      if (!this.onSeriesClick.hasListeners) return

      let tag = rangeMarkers?.hitAt(event.point)?.interactionTag
      if (typeof tag !== 'string' || !this.seriesState.get(tag)?.plot.isEnabled)
        tag = event.frame.resolve(plotSelection)[0]?.interactionTag
      if (typeof tag === 'string') this.onSeriesClick.emit({ tag, event })
    })

    let highlight: Highlight | null = null

    if (plots.length > 1) {
      highlight = new Highlight({
        selection: hoverSelection,
        class: 'highlighted',
        debounce: rangeMarkers ? this.chartOptions.areaHoverDebounce : undefined,
        onHighlight: target => {
          const root = target.parentElement
          if (root && areaRoots.has(root) && root !== this.plot.root.lastElementChild) this.plot.root.append(root)
        },
        onDehighlight: target => {
          const root = target.parentElement
          if (!root || !areaRoots.has(root)) return

          // Восстанавливаем порядок добавления серий, включая добавленные во время подсветки.
          const order = [...this.seriesState.values()].map(({ plot }) => plot.getRootElement())
          const index = order.indexOf(root)
          if (index === -1) return
          const next = order[index + 1] ?? null
          if (root.nextElementSibling !== next) this.plot.root.insertBefore(root, next)
        },
      })

      if (this.highlightSync) highlight.syncWith(this.highlightSync)
    }

    this.interactionComponents = [
      callbacks,
      presentation,
      ...(highlight ? [highlight] : []),
      new VerticalLine({ binding: axisBinding, offset: { start: -4, end: 0 } }),
      ...this.markerOverlays,
      new ChartTooltip({
        selection,
        binding: axisBinding.pivot('nearest'),
        cursorBinding: presentation.animate(selection.cursor()),
        exposeHighlights: highlight ? [highlight] : [],
        onHide: () => this.tooltipCtx.value = null,
        onPositionChange: ctx => this.tooltipCtx.value = ctx,
      }),
    ]

    for (const component of this.interactionComponents) this.interaction.addComponent(component)
  }

  private yLabels({
    formatValue,
    fractional = false,
    minValue,
    onlyFitted = true,
    slotWidth,
  }: TimeSeriesValueFormat): LabelsOptions {
    const steps = [
      ...(fractional ? [0.01, 0.02, 0.05, 0.1, 0.2, 0.5] : []),
      1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000,
    ]
    const candidates = labelCandidates({ step: steps })
    const candidateSteps = candidates.map(candidate => (candidate.source as { step: number }).step)

    return {
      values: candidates,
      labelForValue: (value, ctx) => formatValue(value, candidateSteps[ctx.candidateIndex]),
      keyForValue: value => `${value}`,
      padding: { clip: 20, flow: 8 },
      labelOffset: 8,
      strategy: 'classic-flow',
      from: minValue,
      onlyFitted,
      slotSize: slotWidth,
    }
  }
}
