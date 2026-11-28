import { axisCoordinate, type Axis } from './Axis'
import type { Point } from './Point'

export type SectionRange = readonly [start: number, end: number]

export function collectSegmentIntersections(from: Point, to: Point, axis: Axis, coordinate: number, intersections: SectionRange[]) {
  const fixed = axisCoordinate(axis)
  const other = fixed === 'x' ? 'y' : 'x'
  const start = from[fixed]
  const end = to[fixed]

  if (coordinate < Math.min(start, end) || coordinate > Math.max(start, end)) return
  if (start === end) {
    intersections.push([Math.min(from[other], to[other]), Math.max(from[other], to[other])])
    return
  }

  const crossing = from[other] + (to[other] - from[other]) * ((coordinate - start) / (end - start))
  intersections.push([crossing, crossing])
}

export function sectionRangesFromIntersections(
  target: SVGPathElement, axis: Axis, coordinate: number, intersections: SectionRange[],
): readonly SectionRange[] {
  const isFilledAt = (value: number) => target.isPointInFill(
    axis === 'horizontal' ? { x: coordinate, y: value } : { x: value, y: coordinate },
  )
  const ranges: SectionRange[] = []
  for (const intersection of intersections.sort(([a], [b]) => a - b)) {
    const [start, end] = intersection
    const previous = ranges.at(-1)
    // Between contour intersections a midpoint is enough to apply the SVG fill rule.
    if (previous && (start <= previous[1] + 1e-6 || isFilledAt((previous[1] + start) / 2))) {
      ranges[ranges.length - 1] = [previous[0], Math.max(previous[1], end)]
      continue
    }
    ranges.push(intersection)
  }

  return ranges
}
