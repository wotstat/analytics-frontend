import type { Slot } from '../../vehicles/metrics/catalog/vehicleMetrics'
import type { AchievementStatisticsRow } from './achievements'

export type IntervalScale = ReturnType<typeof intervalScale>

export function intervalScale(
  rows: AchievementStatisticsRow[],
  metrics: Slot[],
  width: number,
  previousValue: (row: AchievementStatisticsRow) => number | null,
  minTickSpacing?: number,
) {
  let min = Infinity
  let max = -Infinity
  for (const row of rows) {
    for (const metric of metrics) {
      const value = row[metric]
      if (value == null || !Number.isFinite(value)) continue
      min = Math.min(min, value)
      max = Math.max(max, value)
    }

    const previous = previousValue(row)
    if (previous === null) continue
    min = Math.min(min, previous)
    max = Math.max(max, previous)
  }

  if (min === Infinity || !width) return { width, ticks: [], position: () => 0 }
  if (min === max) {
    const ticks = minTickSpacing ? [min] : []
    return { width, ticks, position: () => width / 2 }
  }

  // Без подписей оси используем весь диапазон без округления нижней границы.
  if (!minTickSpacing) {
    return { width, ticks: [], position: (value: number) => width * (value - min) / (max - min) }
  }

  const step = Math.max(1, (max - min) / Math.max(1, width / minTickSpacing))
  const magnitude = 10 ** Math.floor(Math.log10(step))
  const tickStep = [1, 2, 2.5, 5, 10]
    .map(n => Math.ceil(n * magnitude))
    .find(n => n >= step)!

  const start = Math.floor(min / tickStep) * tickStep
  const ticks: number[] = []
  for (let tick = start; tick <= max; tick += tickStep) ticks.push(tick)

  return { width, ticks, position: (value: number) => width * (value - start) / (max - start) }
}
