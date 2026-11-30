import { computed, markRaw, onScopeDispose, watch, type Ref } from 'vue'
import { loading, mergeStatuses, success, type Status } from '@/db'
import { getArenaTeamSides, type ArenaTeamSide } from '@/shared/game/domain/arenas/arenas'
import { battleModeTargets } from '@/shared/game/domain/battleModes/battleModeSelection'
import type { GameVendor } from '@/shared/game/domain/wot'
import { TimeSeriesAnnotationLayer } from '@/shared/ui/chart/timeSeries/annotations/TimeSeriesAnnotationLayer'
import { useLegend, type LegendItem } from '@/shared/ui/chart/legend/useLegend'
import { TimeSeriesChart } from '@/shared/ui/chart/timeSeries/chart/TimeSeriesChart'
import type { TimeSeries } from '@/shared/ui/chart/timeSeries/chart/timeSeries'
import { minimumTimeSeriesWindow, TimeSeriesViewport } from '@/shared/ui/chart/timeSeries/chart/TimeSeriesViewport'
import { movingAveragePoints } from '@/shared/ui/chart/timeSeries/utils/movingAverage'
import { useHistoryAnnotationSettings, type HistoryAnnotationState } from '../../shared/history/annotations/settings/useHistoryAnnotationSettings'
import { useHistoryEventStyles } from '../../shared/history/annotations/events/useHistoryEventStyles'
import { historyDayStart, type HistoryAverageWindow, type HistoryStep } from '../../shared/history/period/historyStep'
import { battleHistoryAxisFromDay } from '../../shared/history/period/battleStatisticsDates'
import { isIncompleteHistoryDay } from '../../shared/history/period/incompleteHistoryDay'
import { useGameVersionAnnotations } from '../../shared/history/annotations/gameVersionAnnotations'
import { useHistoryEventAnnotations } from '../../shared/history/annotations/events/useHistoryEventAnnotations'
import { historyChartAnnotations } from '../../shared/history/annotations/historyChartAnnotations'
import { prepareHistoryPoints, type HistoryPoint } from '../../shared/history/period/historyPoints'
import type { InteractionTag } from '@/shared/uiKit/chart/universalChart/interaction/core/InteractionSource'
import type { MapFilters } from '../filters/mapFilters'
import { mapMetrics, type MapMetricSlot } from '../metrics/catalog/mapMetrics'
import { formatMapMetricValue, mapMetricFormat, spawnBalanceDifference } from '../metrics/formatMapMetricValue'
import { mapHistoryQueries, type MapHistoryRow, type MapHistoryTeam } from '../metrics/mapStatisticsQuery'
import { useMapMetricQueries } from '../metrics/useMapMetricQueries'

type MapHistorySource = LegendItem & {
  tag: string
  arenaTag: string | null
  filters: MapFilters
  layout?: { game: GameVendor, gameplay: string }
}

type MapHistoryOptions = {
  sources: readonly MapHistorySource[]
  annotationRegions: MapFilters['regions']
  beforeDay: string
  minBattles: number
  slot: MapMetricSlot
  delta: boolean
  byTeam?: boolean
  step: HistoryStep
  averageWindow: HistoryAverageWindow
}

export type MapHistoryPoint = HistoryPoint & { team2WinRate?: number | null }

type MapHistoryLine = { team?: MapHistoryTeam, points: (MapHistoryPoint | null)[] }
type MapHistoryLegendItem = LegendItem & { tag: string, team?: MapHistoryTeam }
type MapHistory = { status: Status, lines: MapHistoryLine[] }
type MapHistoryQueries = ReturnType<typeof mapHistoryQueries>
type HistoryPreparation = Pick<MapHistoryOptions, 'beforeDay' | 'step' | 'byTeam' | 'minBattles'> & { metric: MapMetricSlot['metric'] }
const battleCountSlot = { metric: 'battles', aggregation: 'value' } as const satisfies MapMetricSlot
const teamColors = { 1: '#30d158', 2: '#ff453a' } as const
const teamSideNames = { top: 'верхний', bottom: 'нижний', left: 'левый', right: 'правый' } satisfies Record<ArenaTeamSide, string>

function teamName(team: MapHistoryTeam, frontline: boolean, side?: ArenaTeamSide) {
  const details: string[] = []
  if (frontline) details.push(team === 1 ? 'атака' : 'оборона')
  if (side) details.push(teamSideNames[side])
  const name = `Команда ${team}`
  return details.length ? `${name} (${details.join(', ')})` : name
}

function historyLineTag(tag: string, team?: MapHistoryTeam) {
  return team === undefined ? tag : JSON.stringify([tag, team])
}

function sameQueries(left: MapHistoryQueries, right: MapHistoryQueries) {
  return left.length === right.length && left.every(({ sql, cache }, index) =>
    sql === right[index].sql && cache === right[index].cache)
}

function applyBattleThreshold(rows: MapHistoryRow[], counts: MapHistoryRow[], minBattles: number) {
  if (minBattles === 0) return rows
  const periodKey = ({ periodStart, team }: MapHistoryRow) => `${periodStart}:${team ?? ''}`
  const countsByPeriod = new Map(counts.map(row => [periodKey(row), row.value]))
  return rows.map(row => {
    if ((countsByPeriod.get(periodKey(row)) ?? 0) > minBattles) return row
    return { ...row, value: null, team2WinRate: null }
  })
}

function preparePoints(rows: MapHistoryRow[], beforeDay: string, step: HistoryStep, fromDay?: string) {
  const from = fromDay === undefined ? undefined : historyDayStart(fromDay)
  rows.sort((a, b) => a.periodStart.localeCompare(b.periodStart))
  return prepareHistoryPoints(rows, { step, until: historyDayStart(beforeDay), from, breakOnMissing: true }, row => {
    if (isIncompleteHistoryDay(row.periodStart, step)) return
    return { value: row.value, details: { team2WinRate: row.team2WinRate } }
  })
}

function prepareLines(rows: MapHistoryRow[],
  { beforeDay, step, byTeam, metric }: HistoryPreparation): MapHistoryLine[] {
  const fromDay = mapMetrics[metric].historyFromDay
  if (!byTeam) return [{ points: preparePoints(rows, beforeDay, step, fromDay) }]

  return ([1, 2] as const).flatMap(team => {
    const selected = (() => {
      if (metric !== 'spawnBalance') return rows.filter(row => row.team === team)
      return rows.map(({ team2WinRate, ...row }) => ({
        ...row,
        value: team === 1 ? row.value : team2WinRate ?? null,
      }))
    })()
    if (!selected.length) return []
    return [{ team, points: preparePoints(selected, beforeDay, step, fromDay) }]
  })
}

function averageHistoryPoints(points: MapHistoryLine['points'], window: number) {
  const averaged = movingAveragePoints(points, window)
  if (!points.some(point => point?.team2WinRate != null)) return averaged

  const secondTeam = movingAveragePoints(points.map(point =>
    point?.team2WinRate == null ? null : { x: point.x, y: point.team2WinRate }), window)
  return averaged.map((point, index) => point && { ...point, team2WinRate: secondTeam[index]?.y })
}

function spawnBalanceDeltaPoints(points: MapHistoryLine['points']) {
  return points.map(point => {
    if (point === null) return null
    const { team2WinRate, ...period } = point
    const y = spawnBalanceDifference(period.y, team2WinRate)
    return y === null ? null : { ...period, y }
  })
}

export function useMapHistories(options: () => MapHistoryOptions, {
  annotationSettings, disabledTags, includeTooltipVersion = false, areaHoverDebounce,
}: {
  annotationSettings?: Ref<HistoryAnnotationState>
  disabledTags?: Ref<ReadonlySet<InteractionTag>>
  includeTooltipVersion?: boolean
  areaHoverDebounce?: number
} = {}) {
  useHistoryEventStyles()
  const context = computed(options)
  const beforeDay = computed(() => context.value.beforeDay)
  const step = computed(() => context.value.step)
  const slot = computed(() => context.value.slot)
  const metric = computed(() => slot.value.metric)
  const minBattles = computed(() => context.value.minBattles)
  const byTeam = computed(() => context.value.byTeam)
  const delta = computed(() => context.value.delta)
  const averageWindow = computed(() => context.value.averageWindow)

  const requestsByTag = computed<Map<string, { metric: MapHistoryQueries, counts: MapHistoryQueries }>>(previous => {
    const { sources, beforeDay, step, slot, delta, byTeam, minBattles } = context.value
    // У баланса респов обе доли считаются по одной выборке боёв.
    const isSpawnBalance = slot.metric === 'spawnBalance'
    const queryByTeam = byTeam && !isSpawnBalance
    const needsBattleCount = minBattles > 0 && slot.metric !== 'battles'
    const fromDay = mapMetrics[slot.metric].historyFromDay
    const entries = sources.flatMap(({ tag, arenaTag, filters }) => {
      if (arenaTag === null) return []
      const metric = mapHistoryQueries(filters, arenaTag, beforeDay, step, slot, delta && !isSpawnBalance, queryByTeam)
      const counts = (() => {
        if (!needsBattleCount) return []
        return mapHistoryQueries(filters, arenaTag, beforeDay, step, battleCountSlot, false, queryByTeam, fromDay)
      })()
      return [[tag, { metric, counts }] as const]
    })

    if (previous?.size === entries.length) {
      const oldEntries = [...previous]
      const unchanged = entries.every(([tag, { metric, counts }], index) => {
        const [oldTag, old] = oldEntries[index]
        return tag === oldTag && sameQueries(metric, old.metric) && sameQueries(counts, old.counts)
      })
      if (unchanged) return previous
    }
    return new Map(entries)
  })
  const { getResult, retryQueries } = useMapMetricQueries<MapHistoryRow>(
    () => [...requestsByTag.value.values()].flatMap(({ metric, counts }) => [...metric, ...counts]), 5,
  )

  const preparation = computed<HistoryPreparation>(() => ({
    beforeDay: beforeDay.value,
    step: step.value,
    byTeam: byTeam.value,
    minBattles: minBattles.value,
    metric: metric.value,
  }))
  const preparedInputs = new WeakMap<MapHistory, {
    settings: HistoryPreparation
    parts: ReturnType<typeof getResult>[]
    metricPartCount: number
  }>()
  const histories = computed<Map<string, MapHistory>>(previous => {
    const settings = preparation.value
    const entries = [...requestsByTag.value].map(([tag, { metric, counts }]): [string, MapHistory] => {
      const existing = previous?.get(tag)
      const metricParts = metric.map(getResult)
      const countParts = counts.map(getResult)
      const parts = [...metricParts, ...countParts]
      const status = mergeStatuses(...parts.map(part => part?.status ?? loading))
      if (status !== success) return [tag, existing?.status === status ? existing : { status, lines: [] }]

      // Other maps can finish loading while this map's inputs are already complete.
      const cached = existing && preparedInputs.get(existing)
      if (existing && cached?.settings === settings && cached.metricPartCount === metricParts.length &&
        cached.parts.length === parts.length &&
        parts.every((part, index) => part === cached.parts[index])) return [tag, existing]

      const rows = metricParts.flatMap(part => part?.data ?? [])
      const battleCounts = settings.metric === 'battles' ? rows : countParts.flatMap(part => part?.data ?? [])
      const lines = prepareLines(applyBattleThreshold(rows, battleCounts, settings.minBattles), settings)
      const history: MapHistory = { status, lines }
      preparedInputs.set(history, { settings, parts, metricPartCount: metricParts.length })
      return [tag, history]
    })

    if (previous?.size === entries.length) {
      const oldEntries = previous.entries()
      if (entries.every(([tag, history]) => {
        const old = oldEntries.next().value
        return old?.[0] === tag && old[1] === history
      })) return previous
    }
    return new Map(entries)
  })
  const status = computed<Status>(() => {
    const statuses = [...histories.value.values()].map(history => history.status)
    return statuses.includes(loading) ? loading : mergeStatuses(...statuses)
  })

  const teamLegendItems = computed(() => context.value.sources.flatMap(source => {
    const history = histories.value.get(source.tag)
    const modes = battleModeTargets(source.filters.battleModes)
    const frontline = modes.length > 0 && modes.every(({ mode }) => mode === 'EPIC_BATTLE')
    const { arenaTag, layout } = source
    const sides = layout && arenaTag !== null
      ? getArenaTeamSides(layout.game, arenaTag, layout.gameplay)
      : undefined

    return (history?.lines ?? []).map(({ team }) => ({
      tag: historyLineTag(source.tag, team),
      name: team === undefined ? source.name : teamName(team, frontline, sides?.[team]),
      color: team === undefined ? source.color : teamColors[team],
      team,
    }))
  }))
  const legend = useLegend<MapHistoryLegendItem>(() => {
    const { sources, byTeam } = context.value
    if (byTeam) return teamLegendItems.value
    return sources.map(source => ({
      tag: source.tag, name: source.name, color: source.color,
      loading: source.arenaTag === null ? source.loading : (histories.value.get(source.tag)?.status ?? loading) === loading,
    }))
  }, { disabledTags })

  const chart = markRaw(new TimeSeriesChart<MapHistoryPoint>(legend.highlightSync, { areaHoverDebounce }))
  const viewport = new TimeSeriesViewport(chart)
  const annotationLayer = new TimeSeriesAnnotationLayer(chart)

  const annotations = useHistoryAnnotationSettings(annotationSettings)
  const regions = computed(() => context.value.annotationRegions)
  const { annotations: versions, versionForPeriod } = useGameVersionAnnotations(annotations.versions, regions, {
    includeTooltipVersion: () => includeTooltipVersion && context.value.sources.length > 0,
  })
  const events = useHistoryEventAnnotations(annotations.enabledEvents, regions)

  const chartAnnotations = computed(() => historyChartAnnotations([...versions.value, ...events.value], annotations.showWotstatOutages.value))
  const hasAnnotationLabels = computed(() => chartAnnotations.value.some(annotation => annotation.label !== undefined))
  watch(chartAnnotations, value => annotationLayer.setAnnotations(value), { immediate: true })
  onScopeDispose(() => annotationLayer.dispose())

  const prepareSeries = computed(() => {
    const window = averageWindow.value
    const isSpawnBalance = metric.value === 'spawnBalance'
    const split = byTeam.value
    const isDelta = delta.value
    const cache = new WeakMap<MapHistoryLine, TimeSeries<MapHistoryPoint>>()

    return (sourceTag: string, line: MapHistoryLine) => {
      const existing = cache.get(line)
      if (existing) return existing

      const tag = historyLineTag(sourceTag, line.team)
      const points = window === null ? line.points : averageHistoryPoints(line.points, window)
      const item = (() => {
        if (split) return { tag, points }
        if (isDelta) {
          if (isSpawnBalance) return { tag, points: spawnBalanceDeltaPoints(points) }
          return { tag, points: points.map(point => point && { ...point, y: Math.abs(point.y) }) }
        }
        if (!isSpawnBalance) return { tag, points }

        const area = points.map(point => point?.team2WinRate == null ? null : { x: point.x, y: point.team2WinRate })
        return { tag, points: points.map((point, index) => area[index] === null ? null : point), area }
      })()
      cache.set(line, item)
      return item
    }
  })
  const series = computed<TimeSeries<MapHistoryPoint>[]>(previous => {
    const prepare = prepareSeries.value
    const items = [...histories.value].flatMap(([tag, history]) => history.lines.map(line => prepare(tag, line)))
    if (previous?.length === items.length && items.every((item, index) => item === previous[index])) return previous
    return items
  })
  const hasValues = computed(() => series.value.some(item => legend.isEnabled(item) && item.points.some(point => point !== null)))

  function formatValue(value: number) {
    return formatMapMetricValue(slot.value, value)
  }

  watch(slot, metricSlot => {
    const format = mapMetricFormat(metricSlot)
    chart.setValueFormat({
      formatValue: (value, step) => formatMapMetricValue(metricSlot, value, step),
      fractional: format === 'percent' || format === 'decimal',
      minValue: 0,
    })
  }, { immediate: true })

  watch(legend.enabledTags, tags => chart.setEnabledSeries(tags), { immediate: true })
  watch([series, step, beforeDay], ([items, step, beforeDay]) => {
    chart.setTimeAxis(step)
    chart.setSeries(items)
    if (!items.some(item => item.points.some(point => point !== null))) {
      if (!context.value.sources.length) viewport.clear()
      return
    }
    viewport.update({
      range: {
        minX: historyDayStart(battleHistoryAxisFromDay),
        maxX: historyDayStart(beforeDay),
      },
      minWindow: minimumTimeSeriesWindow(step),
      resetKey: step,
    })
  }, { immediate: true })

  function retrySource(tag: string) {
    const requests = requestsByTag.value.get(tag)
    if (requests) retryQueries([...requests.metric, ...requests.counts])
  }

  return { chart, legend, histories, hasValues, status, retry: retryQueries, retrySource, formatValue, annotations, hasAnnotationLabels, versionForPeriod }
}
