import { globalChartRenderManagerSteps4 } from '@/shared/ui/chart/VueChartRenderManager'
import { UniversalChart } from '@/shared/uiKit/chart/universalChart/UniversalChart'
import { AutoLine } from '@/shared/uiKit/chart/universalChart/plot/line/autoLine/AutoLine'
import { AutoLineArea } from '@/shared/uiKit/chart/universalChart/plot/line/autoLine/AutoLineArea'
import { ChartClip } from '@/shared/uiKit/chart/universalChart/defs/ChartClip'
import { AutoLabels } from '@/shared/uiKit/chart/universalChart/labels/autoLabels/AutoLabels'
import { labelCandidates } from '@/shared/uiKit/chart/universalChart/labels/autoLabels/generators/labelCandidates'
import { TicksByLabels } from '@/shared/uiKit/chart/universalChart/ticks/TicksByLabels'
import type { Point } from '@/shared/uiKit/chart/universalChart/utils/Point'

export type StatisticsMetaSeries = {
  color: string
  points: (Point | null)[]
  area?: (Point | null)[]
  showAreaLines?: boolean
}

const DAY = 86_400_000
const shortDate = new Intl.DateTimeFormat('ru', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })

function timeAxis(from: number, until: number) {
  const days = Math.max(0, Math.floor((until - from) / DAY))
  if (days < 365) {
    const intervals = Math.min(4, days)
    const dates = Array.from({ length: intervals + 1 }, (_, i) => from + Math.round(i * days / (intervals || 1)) * DAY)
    return { values: labelCandidates({ values: dates }), labelForValue: (value: number) => shortDate.format(value) }
  }

  const firstYear = new Date(from).getUTCFullYear()
  const yearCount = new Date(until).getUTCFullYear() - firstYear + 1
  const years = Array.from({ length: yearCount }, (_, i) => Math.max(from, Date.UTC(firstYear + i, 0, 1)))
  return { values: labelCandidates({ values: years }), labelForValue: (value: number) => String(new Date(value).getUTCFullYear()) }
}

export class StatisticsHistoryChart extends UniversalChart {
  constructor(series: StatisticsMetaSeries[], from: number, until: number, formatValue: (value: number, step: number) => string) {
    super({ layoutVariant: 'vertical', renderManager: globalChartRenderManagerSteps4, minLayoutSize: { top: 14, right: 12 } })

    const x = new AutoLabels('horizontal', {
      ...timeAxis(from, until), strategy: 'classic-flow', labelOffset: 8, padding: 4,
    })
    const clip = new ChartClip('center')
    let min = Infinity
    let max = -Infinity

    for (const { color, points, area, showAreaLines = true } of series) {
      for (const point of points) {
        if (point === null) continue
        min = Math.min(min, point.y)
        max = Math.max(max, point.y)
      }
      for (const point of area ?? []) {
        if (point === null) continue
        min = Math.min(min, point.y)
        max = Math.max(max, point.y)
      }

      const options = { color, classes: 'meta-history-line', smoothing: 0 }
      if (area) {
        const plot = new AutoLineArea({ ...options, lines: showAreaLines }).clipBy(clip)
        plot.setPoints(points, area)
        this.addPlot(plot, 'plot')
      } else {
        const plot = new AutoLine(options).clipBy(clip)
        plot.setPoints(points)
        this.addPlot(plot, 'plot')
      }
    }

    if (!Number.isFinite(min)) {
      min = 0
      max = 1
    }

    const range = Math.max(max - min, Math.abs(max) * 0.04, 1)
    const minY = Math.max(0, min - range * 0.05)
    const maxY = max + range * 0.1
    const rawStep = (maxY - minY) / 4
    const magnitude = 10 ** Math.floor(Math.log10(rawStep))
    const step = [1, 2, 2.5, 5, 10].find(value => value * magnitude >= rawStep)! * magnitude

    const y = new AutoLabels('vertical', {
      values: labelCandidates({ step }), labelForValue: value => formatValue(value, step),
      from: minY, to: maxY, strategy: 'classic-flow', labelOffset: 14, padding: 8,
    })

    this.addDefs(clip)
      .addPlot(new TicksByLabels(y, { classes: 'meta-grid-y' }), 'ticks')
      .addPlot(new TicksByLabels(x, { classes: 'meta-grid-x' }), 'ticks')
      .addSlot('bottom', x, 'labels').addSlot('left', y, 'labels')
    this.setRenderBounds({ minX: from, maxX: until, minY, maxY })
  }
}
