import type { Bounds } from '@/shared/uiKit/chart/universalChart/utils/Bounds'
import type { TimeSeries, TimeSeriesPoint } from '../chart/timeSeries'

export const smoothingNoiseThreshold = 0.06
const minSamples = 7

type NoiseViewport = Pick<Bounds, 'minX' | 'maxX' | 'minY' | 'maxY'>

function isValidPoint(point: TimeSeriesPoint | null | undefined): point is TimeSeriesPoint {
  return point != null && Number.isFinite(point.x) && Number.isFinite(point.y)
}

function measureNoise(points: readonly (TimeSeriesPoint | null)[]) {
  const samples: { x: number, y: number, deviation: number }[] = []
  let minY = Infinity
  let maxY = -Infinity

  for (let index = 0; index < points.length; index++) {
    const point = points[index]
    if (!isValidPoint(point)) continue
    minY = Math.min(minY, point.y)
    maxY = Math.max(maxY, point.y)

    const left = points[index - 1]
    const right = points[index + 1]
    if (!isValidPoint(left) || !isValidPoint(right)) continue
    if (point.x <= left.x || right.x <= point.x) continue

    // Наклон между соседями убирает локальный тренд и учитывает неравные интервалы.
    const fraction = (point.x - left.x) / (right.x - left.x)
    const expected = left.y + (right.y - left.y) * fraction
    samples.push({ x: point.x, y: point.y, deviation: Math.abs(point.y - expected) })
  }

  // Порядок по величине отклонения сохраняется при зуме и сдвиге окна.
  samples.sort((a, b) => a.deviation - b.deviation)
  return { minY, maxY, samples }
}

const noiseMeasurements = new WeakMap<readonly (TimeSeriesPoint | null)[], ReturnType<typeof measureNoise>>()

function getNoiseMeasurement(points: readonly (TimeSeriesPoint | null)[]) {
  let measurement = noiseMeasurements.get(points)
  if (measurement === undefined) {
    measurement = measureNoise(points)
    noiseMeasurements.set(points, measurement)
  }
  return measurement
}

export function timeSeriesNoiseScore(series: readonly TimeSeries[], viewport?: NoiseViewport): number | null {
  let minY = Infinity
  let maxY = -Infinity
  let deviation: number | null = null

  for (const { enabled, points, area } of series) {
    if (enabled === false) continue

    for (const line of area ? [points, area] : [points]) {
      const { minY: lineMinY, maxY: lineMaxY, samples } = getNoiseMeasurement(line)
      minY = Math.min(minY, lineMinY)
      maxY = Math.max(maxY, lineMaxY)

      const visible = viewport ? samples.filter(({ x, y }) =>
        x >= viewport.minX && x <= viewport.maxX && y >= viewport.minY && y <= viewport.maxY) : samples
      if (visible.length < minSamples) continue

      const lowerMiddle = Math.floor((visible.length - 1) / 2)
      const upperMiddle = Math.floor(visible.length / 2)
      const median = (visible[lowerMiddle].deviation + visible[upperMiddle].deviation) / 2
      deviation = Math.max(deviation ?? 0, median)
    }
  }
  if (deviation === null) return null

  const span = viewport ? viewport.maxY - viewport.minY : maxY - minY
  return span > 0 ? Math.min(1, deviation / span) : 0
}

export function hasNoisyTimeSeries(series: readonly TimeSeries[], threshold = smoothingNoiseThreshold) {
  const score = timeSeriesNoiseScore(series)
  return score !== null && score >= threshold
}
