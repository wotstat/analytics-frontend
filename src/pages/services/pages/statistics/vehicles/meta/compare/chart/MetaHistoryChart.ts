import { movingAveragePoints } from '@/shared/ui/chart/timeSeries/utils/movingAverage'
import type { Point } from '@/shared/uiKit/chart/universalChart/utils/Point'
import type { VehicleHistoryPeriod } from '../../../shared/types'
import type { Slot } from '../../../metrics/catalog/vehicleMetrics'
import { nextHistoryPeriod, type HistoryStep, type HistoryAverageWindow } from '../../../../shared/history/period/historyStep'

export type MetaHistorySeries = { color: string, history: VehicleHistoryPeriod[], slot?: Slot }
export type MetaHistoryOptions = { fromDay?: string, step?: HistoryStep, averageWindow?: HistoryAverageWindow }

export function vehicleHistoryPoints(source: MetaHistorySeries, slot: Slot, from: number, until: number,
  { step = 'day', averageWindow = 3 }: MetaHistoryOptions) {
  const rawPoints: (Point | null)[] = []
  let previous = 0

  for (const row of source.history) {
    const x = new Date(`${row.periodStart}T00:00:00Z`).getTime()
    if (x < from || x > until) continue
    if (previous && x > nextHistoryPeriod(previous / 1000, step) * 1000) rawPoints.push(null)
    previous = x

    const value = row[source.slot ?? slot]
    rawPoints.push(value == null || !Number.isFinite(value) ? null : { x, y: value })
  }

  // Соединяем участки после сглаживания, не усредняя значения через пропуски.
  const averaged = averageWindow === null ? rawPoints : movingAveragePoints(rawPoints, averageWindow)
  return averaged.filter((point): point is Point => point !== null)
}
