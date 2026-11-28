import type { LegendItem } from '../legend/useLegend'

export type SeriesTooltipItem = Pick<LegendItem, 'tag' | 'name' | 'color'> & {
  value?: number | null
  highlighted?: boolean
}

const MAX_ROWS_PER_COLUMN = 10

export function splitTooltipRows<T>(items: readonly T[], maxColumns = 3) {
  const count = Math.max(1, Math.min(maxColumns, Math.ceil(items.length / MAX_ROWS_PER_COLUMN)))
  const baseSize = Math.floor(items.length / count)
  const remainder = items.length % count
  let offset = 0

  return Array.from({ length: count }, (_, index) => {
    const size = baseSize + Number(index < remainder)
    const column = items.slice(offset, offset + size)
    offset += size
    return column
  })
}
