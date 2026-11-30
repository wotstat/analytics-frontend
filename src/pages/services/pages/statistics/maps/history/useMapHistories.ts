import { computed, markRaw, onScopeDispose, watch, type Ref } from 'vue'
import { loading } from '@/db'
import { getArenaTeamSides, type ArenaTeamSide } from '@/shared/game/domain/arenas/arenas'
import { battleModeTargets } from '@/shared/game/domain/battleModes/battleModeSelection'
import type { GameVendor } from '@/shared/game/domain/wot'
import { TimeSeriesAnnotationLayer } from '@/shared/ui/chart/timeSeries/annotations/TimeSeriesAnnotationLayer'
import { useLegend, type LegendItem } from '@/shared/ui/chart/legend/useLegend'
import { TimeSeriesChart } from '@/shared/ui/chart/timeSeries/chart/TimeSeriesChart'
import { minimumTimeSeriesWindow, TimeSeriesViewport } from '@/shared/ui/chart/timeSeries/chart/TimeSeriesViewport'
import { useHistoryAnnotationSettings, type HistoryAnnotationState } from '../../shared/history/annotations/settings/useHistoryAnnotationSettings'
import { useHistoryEventStyles } from '../../shared/history/annotations/events/useHistoryEventStyles'
import { historyDayStart } from '../../shared/history/period/historyStep'
import { battleHistoryAxisFromDay } from '../../shared/history/period/battleStatisticsDates'
import { useGameVersionAnnotations } from '../../shared/history/annotations/gameVersionAnnotations'
import { useHistoryEventAnnotations } from '../../shared/history/annotations/events/useHistoryEventAnnotations'
import { historyChartAnnotations } from '../../shared/history/annotations/historyChartAnnotations'
import type { InteractionTag } from '@/shared/uiKit/chart/universalChart/interaction/core/InteractionSource'
import type { MapFilters } from '../filters/mapFilters'
import { formatMapMetricValue, mapMetricFormat } from '../metrics/formatMapMetricValue'
import type { MapHistoryTeam } from '../metrics/mapStatisticsQuery'
import { historyLineTag, useMapHistoryData, type MapHistoryDataOptions, type MapHistoryPoint } from './useMapHistoryData'

type MapHistorySource = LegendItem & {
  tag: string
  arenaTag: string | null
  filters: MapFilters
  layout?: { game: GameVendor, gameplay: string }
}

type MapHistoryOptions = Omit<MapHistoryDataOptions, 'sources'> & {
  sources: readonly MapHistorySource[]
  annotationRegions: MapFilters['regions']
}
type MapHistoryLegendItem = LegendItem & { tag: string, team?: MapHistoryTeam }

const teamColors = { 1: '#30d158', 2: '#ff453a' } as const
const teamSideNames = { top: 'верхний', bottom: 'нижний', left: 'левый', right: 'правый' } satisfies Record<ArenaTeamSide, string>

function teamName(team: MapHistoryTeam, frontline: boolean, side?: ArenaTeamSide) {
  const details: string[] = []
  if (frontline) details.push(team === 1 ? 'атака' : 'оборона')
  if (side) details.push(teamSideNames[side])
  const name = `Команда ${team}`
  return details.length ? `${name} (${details.join(', ')})` : name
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
  const { series, histories, status, retry, retrySource } = useMapHistoryData(() => context.value)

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

  return { chart, legend, histories, hasValues, status, retry, retrySource, formatValue, annotations, hasAnnotationLabels, versionForPeriod }
}
