import { DAY } from '@/shared/ui/chart/timeSeries/utils/timeSeriesTime'
import { historyDayString, historyPeriodWindow, nextHistoryPeriod, type HistoryStep } from './historyStep'

export type HistoryPoint = {
  x: number
  y: number
  periodStart: string
  periodEnd: string
  step: HistoryStep
}

export function prepareHistoryPoints<Row extends { periodStart: string }, Details extends object>(
  rows: readonly Row[],
  { step, until, from, breakOnMissing }: { step: HistoryStep, until: number, from?: number, breakOnMissing: boolean },
  read: (row: Row) => ({ value: number | null, details: Details } | undefined),
) {
  const points: (HistoryPoint & Details | null)[] = []
  let previous: number | null = null

  for (const row of rows) {
    const result = read(row)
    if (!result) continue
    const { value, details } = result
    if (value === null || !Number.isFinite(value)) {
      if (breakOnMissing && previous !== null) {
        points.push(null)
        previous = null
      }
      continue
    }

    const { start, end } = historyPeriodWindow(row.periodStart, step, until)
    const coveredStart = from === undefined ? start : Math.max(start, from)
    if (from !== undefined && coveredStart >= end) continue

    // Короткие пропуски соединяем без добавления точек.
    if (previous !== null && start - nextHistoryPeriod(previous, step) > 4 * DAY) points.push(null)
    points.push({
      ...details,
      x: (coveredStart + end) / 2,
      y: value,
      periodStart: coveredStart === start ? row.periodStart : historyDayString(coveredStart),
      periodEnd: historyDayString(end - DAY),
      step,
    })
    previous = start
  }

  return points
}
