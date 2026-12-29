import { globalChartRenderManagerSteps4 } from '@/shared/ui/chart/VueChartRenderManager'
import { UniversalChart } from '@/shared/uiKit/chart/universalChart/UniversalChart'
import { AutoLine } from '@/shared/uiKit/chart/universalChart/plot/line/autoLine/AutoLine'
import {
  vehicleHistoryPoints,
  type MetaHistoryOptions,
  type MetaHistorySeries,
} from '../../../../vehicles/meta/compare/chart/MetaHistoryChart'
import type { Slot } from '../../../../vehicles/metrics/catalog/vehicleMetrics'

export type AchievementLine = MetaHistorySeries & {
  slot: Slot
  name?: string
  muted?: boolean
}

export type AchievementChartLabel = Pick<AchievementLine, 'slot' | 'name' | 'color'> & { value: number }

export function achievementChart(lines: AchievementLine[], until: number, options: MetaHistoryOptions) {
  const chart = new UniversalChart({
    renderManager: globalChartRenderManagerSteps4,
    renderBoundsPxPadding: { vertical: 22, horizontal: 3 },
  })
  const labels: AchievementChartLabel[] = []

  for (const [index, line] of lines.entries()) {
    const points = vehicleHistoryPoints(line, line.slot, 0, until, options)
    const last = points.at(-1)
    if (!last) continue

    const { color, slot, name } = line
    const classes = index === 0 ? ['primary'] : []
    if (line.muted) classes.push('muted')

    const plot = new AutoLine({ color, classes, smoothing: 0 })
    plot.setPoints(points)
    chart.addPlot(plot, 'plot', { placement: 'back' })
    labels.push({ color, slot, name, value: last.y })
  }

  return { chart, labels }
}
