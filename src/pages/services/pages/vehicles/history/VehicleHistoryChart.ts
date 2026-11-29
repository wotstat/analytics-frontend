import { TimeSeriesChart, type TimeSeriesHit } from '@/shared/ui/chart/timeSeries/chart/TimeSeriesChart'
import { TimeSeriesAnnotationLayer } from '@/shared/ui/chart/timeSeries/annotations/TimeSeriesAnnotationLayer'
import { TimeSeriesViewport, minimumTimeSeriesWindow } from '@/shared/ui/chart/timeSeries/chart/TimeSeriesViewport'
import type { TimeSeries } from '@/shared/ui/chart/timeSeries/chart/timeSeries'
import { movingAveragePoints } from '@/shared/ui/chart/timeSeries/utils/movingAverage'
import type { VehicleHistoryPeriod, VehicleHistorySeries } from '../shared/types'
import { availableSlots, type Slot } from '../metrics/catalog/vehicleMetrics'
import { formatSlotValue } from '../metrics/utils/formatMetricValue'
import { historyDayStart, nextHistoryPeriod, type HistoryAverageWindow, type HistoryStep } from '../../shared/history/period/historyStep'
import { battleHistoryAxisFromDay } from '../../shared/history/period/battleStatisticsDates'
import type { HistoryAnnotation } from '../../shared/history/annotations/utils/historyAnnotations'
import { historyChartAnnotations } from '../../shared/history/annotations/historyChartAnnotations'
import { prepareHistoryPoints, type HistoryPoint } from '../../shared/history/period/historyPoints'

type VehicleHistoryPoint = HistoryPoint & { battles: number | null, slot: Slot }

export type VehicleHistoryHit = TimeSeriesHit<VehicleHistoryPoint>

export class VehicleHistoryChart extends TimeSeriesChart<VehicleHistoryPoint> {
  private readonly viewport = new TimeSeriesViewport(this)
  private readonly annotationLayer = new TimeSeriesAnnotationLayer(this)
  private rawSeries: readonly TimeSeries<VehicleHistoryPoint>[] = []
  private averageWindow: HistoryAverageWindow = null
  private labelSlot: Slot | null = null
  private historyAnnotations: readonly HistoryAnnotation[] = []
  private outagesVisible = false

  setHistoryAverage(window: HistoryAverageWindow) {
    if (this.averageWindow === window) return
    this.averageWindow = window
    this.updateSeries()
  }

  setHistories(series: VehicleHistorySeries[], slot: Slot, today: string, step: HistoryStep) {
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
    this.rawSeries = series.map(item => ({
      tag: item.tag,
      points: this.preparePoints(item.history, item.slot ?? slot, until, step),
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
    if (window === null) {
      this.setSeries(this.rawSeries)
      return
    }
    this.setSeries(this.rawSeries.map(({ tag, points }) => ({
      tag,
      points: movingAveragePoints(points, window),
    })))
  }

  private preparePoints(history: VehicleHistoryPeriod[], slot: Slot, until: number, step: HistoryStep) {
    const breakOnMissing = availableSlots[slot].history.isValidValue !== undefined
    return prepareHistoryPoints(history, { step, until, breakOnMissing }, row => ({
      value: row[slot] ?? null,
      details: { battles: row.battles ?? null, slot },
    }))
  }
}
