import type { TooltipCtx } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/chartTooltip/ChartTooltip'
import type { LegendItem } from '../../legend/useLegend'
import type { TimeSeriesHit } from '../chart/TimeSeriesChart'
import type { TimeSeriesPoint } from '../chart/timeSeries'

export function timeSeriesTooltipRows<TPoint extends TimeSeriesPoint, TItem extends LegendItem>(
  ctx: TooltipCtx<TimeSeriesHit<TPoint>>, sources: readonly TItem[],
) {
  const hits = new Map(ctx.hits.map(hit => [hit.interactionTag, hit]))
  return sources.map(source => {
    const hit = hits.get(source.tag)
    return {
      ...source,
      value: hit?.datum.y,
      point: hit?.datum,
      highlighted: hit !== undefined && ctx.highlights.some(highlight => highlight.isHighlighted(hit)),
    }
  })
}
