import { TimeSeriesChart, type TimeSeriesHit } from '@/shared/ui/chart/timeSeries/chart/TimeSeriesChart'
import { TimeSeriesAnnotationLayer } from '@/shared/ui/chart/timeSeries/annotations/TimeSeriesAnnotationLayer'
import { TimeSeriesViewport, minimumTimeSeriesWindow } from '@/shared/ui/chart/timeSeries/chart/TimeSeriesViewport'
import type { TimeSeries } from '@/shared/ui/chart/timeSeries/chart/timeSeries'
import { movingAveragePoints } from '@/shared/ui/chart/timeSeries/utils/movingAverage'
import type { VehicleHistoryPeriod, VehicleHistorySeries } from '../shared/types'
import { availableSlots, formatSlotValue, type Slot } from '../metrics/catalog/vehicleMetrics'
import { historyDayStart, nextHistoryPeriod, type HistoryAverageWindow, type HistoryStep } from '../../shared/history/period/historyStep'
import { battleHistoryAxisFromDay } from '../../shared/history/period/battleStatisticsDates'
import type { HistoryAnnotation } from '../../shared/history/annotations/utils/historyAnnotations'
import { historyChartAnnotations } from '../../shared/history/annotations/historyChartAnnotations'
import { prepareHistoryPoints, type HistoryPoint } from '../../shared/history/period/historyPoints'

type VehicleHistoryPoint = HistoryPoint & { battles: number | null, slot: Slot }

type PreparedHistory = {
  history: VehicleHistoryPeriod[]
  slot: Slot
  until: number
  step: HistoryStep
  raw: TimeSeries<VehicleHistoryPoint>
  averaged?: { window: number, series: TimeSeries<VehicleHistoryPoint> }
}

export type VehicleHistoryHit = TimeSeriesHit<VehicleHistoryPoint>

export class VehicleHistoryChart extends TimeSeriesChart<VehicleHistoryPoint> {
  private readonly viewport = new TimeSeriesViewport(this)
  private readonly annotationLayer = new TimeSeriesAnnotationLayer(this)
  private preparedHistories = new Map<string, PreparedHistory>()
  private averageWindow: HistoryAverageWindow = null
  private labelSlot: Slot | null = null
  private historyAnnotations: readonly HistoryAnnotation[] = []
  private outagesVisible = false

  setHistoryAverage(window: HistoryAverageWindow) {
    if (this.averageWindow === window) return
    this.averageWindow = window
    this.updateSeries()
  }

  setHistories(series: VehicleHistorySeries[], slot: Slot, today: string, step: HistoryStep, initialMinX?: number) {
    if (this.labelSlot !== slot) {
      const definition = availableSlots[slot]
      this.setValueFormat({
        formatValue: (value, tickStep) => formatSlotValue(slot, value, tickStep),
        fractional: 'format' in definition && (definition.format === 'decimal' || definition.format === 'percent'),
        minValue: 0,
      })
      this.labelSlot = slot
    }

    // Готовые данные за сегодняшний день занимают полный интервал на оси.
    const until = Math.max(historyDayStart(today), ...series.flatMap(item => {
      const last = item.history.at(-1)
      return last ? [nextHistoryPeriod(historyDayStart(last.periodStart), step)] : []
    }))
    this.preparedHistories = new Map(series.map(({ tag, history, slot: itemSlot }) => {
      const metric = itemSlot ?? slot
      const cached = this.preparedHistories.get(tag)
      if (cached?.history === history && cached.slot === metric && cached.until === until && cached.step === step) {
        return [tag, cached]
      }

      const points = history.length ? this.preparePoints(history, metric, until, step) : []
      return [tag, { history, slot: metric, until, step, raw: { tag, points } }]
    }))

    this.setTimeAxis(step)
    this.updateSeries()

    const starts = series.flatMap(item => item.history.length ? [historyDayStart(item.history[0].periodStart)] : [])
    if (!starts.length) {
      if (!series.length) this.viewport.clear()
      return
    }
    this.viewport.update({
      range: {
        minX: Math.min(...starts, historyDayStart(battleHistoryAxisFromDay)),
        maxX: until,
      },
      initialMinX,
      minWindow: minimumTimeSeriesWindow(step),
      resetKey: step,
    })
  }

  showAll() {
    this.viewport.showAll()
  }

  override dispose() {
    this.annotationLayer.dispose()
    super.dispose()
  }

  setHistoryAnnotations(annotations: readonly HistoryAnnotation[]) {
    this.historyAnnotations = annotations
    this.updateHistoryAnnotations()
  }

  setOutagesVisible(visible: boolean) {
    this.outagesVisible = visible
    this.updateHistoryAnnotations()
  }

  private updateHistoryAnnotations() {
    this.annotationLayer.setAnnotations(historyChartAnnotations(this.historyAnnotations, this.outagesVisible))
  }

  private updateSeries() {
    const window = this.averageWindow
    const series = [...this.preparedHistories.values()].map(history => {
      const { raw, averaged } = history
      if (window === null || !raw.points.length) return raw
      if (averaged?.window === window) return averaged.series

      const item = { tag: raw.tag, points: movingAveragePoints(raw.points, window) }
      history.averaged = { window, series: item }
      return item
    })
    this.setSeries(series)
  }

  private preparePoints(history: VehicleHistoryPeriod[], slot: Slot, until: number, step: HistoryStep) {
    const breakOnMissing = availableSlots[slot].history.isValidValue !== undefined
    return prepareHistoryPoints(history, { step, until, breakOnMissing }, row => ({
      value: row[slot] ?? null,
      details: { battles: row.battles ?? null, slot },
    }))
  }
}
