import { Point } from '../../../../utils/Point'
import { axisCoordinate, type Axis } from '../../../../utils/Axis'
import { collectSegmentIntersections, type SectionRange } from '../../../../utils/axisSections'

export type StrokeSubpath = {
  readonly nodes: Float64Array
  readonly start: Point
  readonly end: Point
  readonly directions: Partial<Record<keyof Point, CoordinateDirection>>
}

type StrokeCurve = { from: Point, to: Point, controls?: readonly [Point, Point] }
type CoordinateDirection = -1 | 0 | 1 | null

export type StrokeProjection = {
  readonly anchor: Point
  readonly distance: number
  readonly subpathIndex: number
}

const AXIS_EPSILON_PX = 0.01
const TARGET_EPSILON_PX = 0.1
const CUBIC_EPSILON_PX = 1e-7
const NODE_SIZE = 6

// Packed endpoints and cubic controls are shared with linePath.zig; no SVG text is involved.
export function strokeSubpathFromNodes(nodes: Float64Array): StrokeSubpath | null {
  if (nodes.length === 0) return null
  return {
    nodes,
    start: nodePoint(nodes, 0),
    end: nodePoint(nodes, nodes.length - NODE_SIZE),
    directions: {},
  }
}

function nodePoint(nodes: Float64Array, offset: number): Point {
  return { x: nodes[offset], y: nodes[offset + 1] }
}

function strokeCurveAt(nodes: Float64Array, offset: number): StrokeCurve {
  const from = nodePoint(nodes, offset - NODE_SIZE)
  const to = nodePoint(nodes, offset)
  if (!Number.isFinite(nodes[offset + 2])) return { from, to }
  return { from, to, controls: [nodePoint(nodes, offset + 2), nodePoint(nodes, offset + 4)] }
}

// Sample where the spring is now; the selected point disambiguates overlapping subpaths.
export function pointOnSubpathsAtAxis(subpaths: readonly StrokeSubpath[], axis: Axis, value: number, target: Point): Point | null {
  return sampleOrNearestAtAxis(subpaths, axis, value, target, 0)
}

export function collectSubpathIntersections(subpath: StrokeSubpath, axis: Axis, value: number, intersections: SectionRange[]) {
  const fixed = axisCoordinate(axis)
  const other = fixed === 'x' ? 'y' : 'x'
  const { start, end, nodes } = subpath

  if (nodes.length === NODE_SIZE) {
    if (start[fixed] === value) intersections.push([start[other], start[other]])
    return
  }

  const direction = subpathDirection(subpath, fixed)
  if (direction === 1 || direction === -1) {
    const first = start[fixed]
    const last = end[fixed]
    if (value < Math.min(first, last) || value > Math.max(first, last)) return

    const point = pointOnSubpathAtCoordinate(subpath, fixed, value)
    if (point) intersections.push([point[other], point[other]])
    return
  }

  for (let offset = NODE_SIZE; offset < nodes.length; offset += NODE_SIZE) {
    collectCurveIntersections(strokeCurveAt(nodes, offset), axis, value, intersections)
  }
}

export function sampleOrNearestAtAxis(subpaths: readonly StrokeSubpath[], axis: Axis, value: number, target: Point, maxAxisDistance = Infinity): Point | null {
  if (!Number.isFinite(value)) return null

  const coordinateKey = axisCoordinate(axis)
  let selected: Point | null = null
  let axisDistance = Infinity
  let distance = Infinity
  let ambiguous = false

  for (const subpath of subpaths) {
    const sampled = pointOnSubpathAtCoordinate(subpath, coordinateKey, value)
    const anchor = sampled ?? nearestSubpathEndpoint(subpath, coordinateKey, value, maxAxisDistance)
    if (!anchor) continue

    const nextAxisDistance = sampled ? 0 : Math.abs(anchor[coordinateKey] - value)
    const targetAnchor = pointOnSubpathAtCoordinate(subpath, coordinateKey, target[coordinateKey])
    const nextDistance = targetAnchor ? dist(targetAnchor, target) : Infinity

    if (!selected || nextAxisDistance < axisDistance || nextAxisDistance === axisDistance && nextDistance < distance) {
      selected = anchor
      axisDistance = nextAxisDistance
      distance = nextDistance
      ambiguous = false
      continue
    }
    if (nextAxisDistance === axisDistance && nextDistance === distance && dist(anchor, selected) > TARGET_EPSILON_PX) {
      ambiguous = true
    }
  }

  return ambiguous ? null : selected
}

function nearestSubpathEndpoint(subpath: StrokeSubpath, coordinateKey: keyof Point, value: number, maxAxisDistance: number): Point | null {
  if (subpathDirection(subpath, coordinateKey) === null) return null
  const first = subpath.start
  const last = subpath.end
  const firstDistance = Math.abs(value - first[coordinateKey])
  const lastDistance = Math.abs(value - last[coordinateKey])
  const nearest = firstDistance <= lastDistance ? first : last
  return Math.abs(value - nearest[coordinateKey]) <= maxAxisDistance ? nearest : null
}

export function subpathDirection(subpath: StrokeSubpath, coordinateKey: keyof Point): CoordinateDirection {
  const cached = subpath.directions[coordinateKey]
  if (cached !== undefined) return cached
  return subpath.directions[coordinateKey] = coordinateDirection(subpath.nodes, coordinateKey === 'x' ? 0 : 1)
}

function coordinateDirection(nodes: Float64Array, axisOffset: 0 | 1): CoordinateDirection {
  let direction: CoordinateDirection = 0
  const otherOffset = 1 - axisOffset

  for (let offset = NODE_SIZE; offset < nodes.length; offset += NODE_SIZE) {
    const from = nodes[offset - NODE_SIZE + axisOffset]
    const to = nodes[offset + axisOffset]
    const cubic = Number.isFinite(nodes[offset + 2])
    const first = cubic ? nodes[offset + 2 + axisOffset] : from
    const second = cubic ? nodes[offset + 4 + axisOffset] : to

    if (from === to) {
      const other = nodes[offset - NODE_SIZE + otherOffset]
      if (nodes[offset + otherOffset] !== other) return null
      if (cubic && (nodes[offset + 2 + otherOffset] !== other || nodes[offset + 4 + otherOffset] !== other)) return null
    }

    if (from <= first && first <= second && second <= to) {
      if (from === to) continue
      if (direction === -1) return null
      direction = 1
    } else {
      if (from < first || first < second || second < to || direction === 1) return null
      direction = -1
    }
  }

  return direction
}

function pointOnSubpathAtCoordinate(subpath: StrokeSubpath, coordinateKey: keyof Point, value: number): Point | null {
  const direction = subpathDirection(subpath, coordinateKey)
  if (direction === null || !Number.isFinite(value)) return null

  const first = subpath.start
  const last = subpath.end
  if (direction === 0) {
    if (Math.abs(value - first[coordinateKey]) <= AXIS_EPSILON_PX) return { ...first, [coordinateKey]: value }
    return null
  }

  const position = value * direction
  const start = first[coordinateKey] * direction
  const end = last[coordinateKey] * direction
  if (position < start - AXIS_EPSILON_PX || position > end + AXIS_EPSILON_PX) return null
  if (position <= start) return { ...first, [coordinateKey]: value }
  if (position >= end) return { ...last, [coordinateKey]: value }

  let low = 1
  let high = subpath.nodes.length / NODE_SIZE - 1
  const axisOffset = coordinateKey === 'x' ? 0 : 1
  while (low < high) {
    const mid = (low + high) >>> 1
    if (subpath.nodes[mid * NODE_SIZE + axisOffset] * direction < position) low = mid + 1
    else high = mid
  }

  const curve = strokeCurveAt(subpath.nodes, low * NODE_SIZE)
  if (!curve.controls) {
    const t = (value - curve.from[coordinateKey]) / (curve.to[coordinateKey] - curve.from[coordinateKey])
    return {
      x: curve.from.x + (curve.to.x - curve.from.x) * t,
      y: curve.from.y + (curve.to.y - curve.from.y) * t,
    }
  }

  const [c1, c2] = curve.controls
  const coordinates = [curve.from[coordinateKey], c1[coordinateKey], c2[coordinateKey], curve.to[coordinateKey]] as const
  const t = cubicParameterAtCoordinate(coordinates, value, 0, 1, direction)
  return { ...cubicPointAt(curve.from, c1, c2, curve.to, t), [coordinateKey]: value }
}

type CubicCoordinates = readonly [number, number, number, number]

function collectCurveIntersections(curve: StrokeCurve, axis: Axis, value: number, intersections: SectionRange[]) {
  if (!curve.controls) {
    collectSegmentIntersections(curve.from, curve.to, axis, value, intersections)
    return
  }

  const fixed = axisCoordinate(axis)
  const other = fixed === 'x' ? 'y' : 'x'
  const [first, second] = curve.controls
  const fixedCoordinates = [curve.from[fixed], first[fixed], second[fixed], curve.to[fixed]] as const
  if (value < Math.min(...fixedCoordinates) || value > Math.max(...fixedCoordinates)) return

  const otherCoordinates = [curve.from[other], first[other], second[other], curve.to[other]] as const
  if (fixedCoordinates.every(coordinate => coordinate === value)) {
    const extrema = cubicExtrema(otherCoordinates).map(t => cubicCoordinateAt(...otherCoordinates, t))
    const coordinates = [otherCoordinates[0], ...extrema, otherCoordinates[3]]
    intersections.push([Math.min(...coordinates), Math.max(...coordinates)])
    return
  }

  // Extrema split the curve into spans with a single crossing along this axis.
  const parameters = [0, ...cubicExtrema(fixedCoordinates), 1]
  for (let i = 1; i < parameters.length; i++) {
    const from = parameters[i - 1]
    const to = parameters[i]
    const start = cubicCoordinateAt(...fixedCoordinates, from)
    const end = cubicCoordinateAt(...fixedCoordinates, to)

    const min = Math.min(start, end) - CUBIC_EPSILON_PX
    const max = Math.max(start, end) + CUBIC_EPSILON_PX
    if (value < min || value > max) continue

    const t = cubicParameterAtCoordinate(fixedCoordinates, value, from, to, Math.sign(end - start))
    const crossing = cubicCoordinateAt(...otherCoordinates, t)
    intersections.push([crossing, crossing])
  }
}

function cubicExtrema([p0, p1, p2, p3]: CubicCoordinates): number[] {
  const a = p3 - 3 * p2 + 3 * p1 - p0
  const b = 2 * (p2 - 2 * p1 + p0)
  const c = p1 - p0

  if (Math.abs(a) < 1e-12) {
    const t = -c / b
    return t > 0 && t < 1 ? [t] : []
  }

  const discriminant = b * b - 4 * a * c
  if (discriminant < 0) return []
  const root = Math.sqrt(discriminant)
  return [(-b - root) / (2 * a), (-b + root) / (2 * a)]
    .filter(t => t > 0 && t < 1)
    .sort((left, right) => left - right)
}

function cubicParameterAtCoordinate(coordinates: CubicCoordinates, value: number, from: number, to: number, direction: number): number {
  if (Math.abs(cubicCoordinateAt(...coordinates, from) - value) < CUBIC_EPSILON_PX) return from
  if (Math.abs(cubicCoordinateAt(...coordinates, to) - value) < CUBIC_EPSILON_PX) return to

  let t = 0
  for (let i = 0; i < 40; i++) {
    t = (from + to) / 2
    const coordinate = cubicCoordinateAt(...coordinates, t)
    if (Math.abs(coordinate - value) < CUBIC_EPSILON_PX) break
    if ((coordinate - value) * direction < 0) from = t
    else to = t
  }
  return t
}

function cubicCoordinateAt(from: number, c1: number, c2: number, to: number, t: number): number {
  const mt = 1 - t
  return mt * mt * mt * from + 3 * mt * mt * t * c1 + 3 * mt * t * t * c2 + t * t * t * to
}

function cubicPointAt(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const mt = 1 - t
  const a = mt * mt * mt
  const b = 3 * mt * mt * t
  const c = 3 * mt * t * t
  const e = t * t * t

  return {
    x: a * p0.x + b * c1.x + c * c2.x + e * p1.x,
    y: a * p0.y + b * c1.y + c * c2.y + e * p1.y,
  }
}

function dist(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}
