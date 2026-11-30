import type { TimeSeries, TimeSeriesPoint } from '../chart/timeSeries'

export const smoothingNoiseThreshold = 0.2
const minSamples = 12

function isValidPoint(point: TimeSeriesPoint | null): point is TimeSeriesPoint {
  return point !== null && Number.isFinite(point.x) && Number.isFinite(point.y)
}

function quantile(sorted: readonly number[], fraction: number) {
  const position = fraction * (sorted.length - 1)
  const lower = Math.floor(position)
  const upper = Math.ceil(position)
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower)
}

export function timeSeriesNoiseScore(points: readonly (TimeSeriesPoint | null)[]): number | null {
  const deviations: number[] = []
  const values: number[] = []

  for (let index = 1; index < points.length - 1; index++) {
    const left = points[index - 1]
    const point = points[index]
    const right = points[index + 1]
    if (!isValidPoint(left) || !isValidPoint(point) || !isValidPoint(right)) continue
    if (point.x <= left.x || right.x <= point.x) continue

    // Наклон между соседями убирает локальный тренд и учитывает неравные интервалы.
    const fraction = (point.x - left.x) / (right.x - left.x)
    const expected = left.y + (right.y - left.y) * fraction
    deviations.push(Math.abs(point.y - expected))
    values.push(point.y)
  }

  if (deviations.length < minSamples) return null

  // Медиана отклонений и диапазон P10–P90 устойчивы к единичным выбросам.
  values.sort((a, b) => a - b)
  const span = quantile(values, 0.9) - quantile(values, 0.1)
  if (!span) return 0

  deviations.sort((a, b) => a - b)
  return Math.min(1, quantile(deviations, 0.5) / span)
}

const noiseScores = new WeakMap<readonly (TimeSeriesPoint | null)[], number | null>()

function isNoisy(points: readonly (TimeSeriesPoint | null)[], threshold: number) {
  let score = noiseScores.get(points)
  if (score === undefined) {
    score = timeSeriesNoiseScore(points)
    noiseScores.set(points, score)
  }
  return score !== null && score >= threshold
}

export function hasNoisyTimeSeries(series: readonly TimeSeries[], threshold = smoothingNoiseThreshold) {
  return series.some(({ enabled, points, area }) => {
    if (enabled === false) return false
    return isNoisy(points, threshold) || (area !== undefined && isNoisy(area, threshold))
  })
}
