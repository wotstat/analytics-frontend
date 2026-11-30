<template>
  <CompareMetaLayout
    class="maps-comparison"
    brand="КАРТЫ"
    :format="context.format"
    :region="presentation.region"
    :heading="mapMetricLabel(metric)"
    :subtitle="presentation.mode"
    :details="presentation.labels.join(' · ')"
    :sources="rivals"
    :show-rivals="rivals.length > 0 && rivals.length <= 2"
    :has-values
    :state-message
    :background>
    <template v-if="$slots.background" #background><slot name="background" /></template>
    <template #value="{ source }">
      <SpawnBalanceValue v-if="source.secondTeamValue !== undefined"
        :first="source.value"
        :second="source.secondTeamValue" />
      <template v-else>{{ source.value }}</template>
    </template>
    <template #image="{ source }">
      <Minimap v-if="source.arenaTag"
        class="source-image"
        :tag="source.arenaTag"
        :game="source.game"
        :gameplay="source.gameplay"
        :show-bases="singleSource"
        show-poi
        size="medium"
        loading="eager" />
    </template>
    <StatisticsHistoryChart :series="lines" :from :until="now" :format-value="formatValue" />
  </CompareMetaLayout>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue'
import { dateToDbDate, error, loading, type Status } from '@/db'
import type { RenderContext } from '@/meta/utils'
import Minimap from '@/shared/game/components/minimap/Minimap.vue'
import { arenaLayoutsLoading } from '@/shared/game/domain/arenas/arenas'
import { arenaCatalog } from '@/shared/game/domain/arenas/catalog'
import { battleModeTargets } from '@/shared/game/domain/battleModes/battleModeSelection'
import { vehicleCatalog } from '@/shared/game/domain/vehicles/catalog'
import { regionToGame } from '@/shared/game/domain/wot'
import { getArenaName, getTankName } from '@/shared/i18n/i18n'
import type { Point } from '@/shared/uiKit/chart/universalChart/utils/Point'
import { battleStatisticsFromDay } from '../../../shared/history/period/battleStatisticsDates'
import CompareMetaLayout from '../../../shared/meta/CompareMetaLayout.vue'
import StatisticsHistoryChart from '../../../shared/meta/chart/StatisticsHistoryChart.vue'
import type { StatisticsMetaSeries } from '../../../shared/meta/chart/StatisticsHistoryChart'
import { useStatisticsMetaReady } from '../../../shared/meta/utils/useStatisticsMetaReady'
import { resolveMapSource } from '../../comparison/utils/resolveMapSource'
import type { MapFilters } from '../../filters/mapFilters'
import { useMapHistoryData } from '../../history/useMapHistoryData'
import { mapMetricLabel, mapMetrics } from '../../metrics/catalog/mapMetrics'
import { formatMapMetricValue, formatMapWinRate } from '../../metrics/formatMapMetricValue'
import SpawnBalanceValue from '../../metrics/SpawnBalanceValue.vue'
import { mapComparisonFilterLabels, tankNamesLabel, tankSelectionLabel } from '../utils/labels'
import { readMapMetaParams } from '../utils/params'

const props = defineProps<{ context: RenderContext, background?: Component }>()
const params = readMapMetaParams(new URL(props.context.url))
const { metric, step, averageWindow, table } = params
const saved = params.sources.filter(source => source.enabled)
const singleSource = saved.length === 1
const sources = computed(() => saved.map(resolveMapSource))

const now = Date.now()
const beforeDay = dateToDbDate(new Date(now))
const from = Date.parse(`${mapMetrics[metric.metric].historyFromDay ?? battleStatisticsFromDay}T00:00:00Z`)
const { series, status } = useMapHistoryData(() => ({
  sources: sources.value,
  beforeDay,
  step,
  averageWindow,
  autoAverageThreshold: 0.04,
  minBattles: table.minBattles,
  slot: metric,
  delta: metric.delta === true,
}))

const state = useStatisticsMetaReady(() => {
  const current: Status[] = [status.value]
  if (saved.length) current.push(arenaCatalog.value.status)
  if (singleSource && arenaLayoutsLoading.value) current.push(loading)
  if (saved.some(source => source.filters.tankTags.length)) current.push(vehicleCatalog.value.status)
  for (const source of sources.value) {
    if (source.resolution === 'loading') current.push(loading)
    if (source.resolution === 'missing' || source.resolution === 'error') {
      current.push({ status: error, reason: 'Не удалось восстановить карту или технику из ссылки сравнения' })
    }
  }
  return current
})

const presentation = computed(() => {
  const filters = sources.value.map(source => source.filters)
  return mapComparisonFilterLabels(filters.length ? filters : [params.filters], filter => {
    if (filter.tankTags.length) return tankNamesLabel(filter.tankTags.map(tag => getTankName(tag)))
    return tankSelectionLabel(filter)
  })
})

const seriesByTag = computed(() => new Map(series.value.map(item => [item.tag, item])))
const rivals = computed(() => sources.value.map(({ tag, arenaTag, filters, color }, index) => {
  const item = seriesByTag.value.get(tag)
  const lastIndex = item?.points.findLastIndex(point => point !== null) ?? -1
  const value = item?.points[lastIndex]?.y
  const secondTeam = item?.area?.[lastIndex]?.y

  return {
    tag, arenaTag, color,
    game: regionToGame(filters.regions[0] ?? 'RU'),
    gameplay: minimapGameplay(filters),
    name: arenaTag === null ? 'Карта из ссылки' : getArenaName(arenaTag),
    value: formatMapMetricValue(metric, value),
    secondTeamValue: secondTeam == null ? undefined : formatMapWinRate(secondTeam),
    details: presentation.value.sources[index] ?? '',
  }
}))

function minimapGameplay(filters: MapFilters) {
  const targets = battleModeTargets(filters.battleModes)
  if (!targets.length) return 'ctf'
  if (targets.length === 1 && targets[0].gameplay) return targets[0].gameplay
  if (targets.every(({ mode }) => mode === 'COMP7' || mode === 'COMP7_LIGHT')) return 'comp7'
  if (targets.every(({ mode }) => mode === 'EPIC_BATTLE')) return 'epic'
  return 'ctf'
}

const toMilliseconds = (point: Point | null) => point && { x: point.x * 1000, y: point.y }
const lines = computed<StatisticsMetaSeries[]>(() => rivals.value.flatMap(({ tag, color }) => {
  const item = seriesByTag.value.get(tag)
  if (!item) return []
  return [{
    color,
    points: item.points.map(toMilliseconds),
    area: item.area?.map(toMilliseconds),
    showAreaLines: rivals.value.length <= 5,
  }]
}))
const hasValues = computed(() => lines.value.some(line => line.points.some(point => point !== null)))

const stateMessage = computed(() => {
  if (params.invalidComparison) return 'Некорректная ссылка сравнения'
  if (!saved.length) return 'Нет включённых источников сравнения'
  if (state.value === 'error') return 'Не удалось загрузить сравнение'
  if (state.value === 'loading') return 'Загружаем историю карт…'
})

const formatValue = (value: number, axisStep: number) => formatMapMetricValue(metric, value, axisStep)
</script>

<style scoped lang="scss">
.maps-comparison.duel {
  :deep(.rival .source-image) {
    width: 112px;
    height: auto;
    aspect-ratio: 1 / 1;
    overflow: hidden;
    border: 1px solid #ffffff36;
    border-radius: 10px;
  }

  &:not(.single-source) {
    :deep(.rivals) {
      min-height: 120px;
      margin-top: 16px;
      margin-bottom: 0;
    }

    :deep(.rival) {
      align-items: center;
      gap: 16px;
      padding-top: 0;
    }

    :deep(.rival:nth-child(2)) {
      flex-direction: row-reverse;
      justify-content: flex-start;
    }

    :deep(.source-image) {
      flex: none;
    }

    :deep(.rivals > .versus) {
      top: 50%;
      bottom: auto;
      transform: translate(-50%, -50%);
    }
  }

  &.single-source {
    :deep(.comparison-body) {
      grid-template-columns: minmax(0, 1fr) fit-content(50%);
    }

    :deep(.plot-panel) {
      grid-column: 1;
      margin-right: 0;
    }

    :deep(.rivals) {
      min-width: 320px;
    }

    :deep(.rival) {
      display: grid;
      grid-template: auto minmax(0, 1fr) / minmax(0, 1fr);
      place-items: center end;
      row-gap: 16px;
    }

    :deep(.rival-info) {
      grid-area: 1 / 1;
      max-width: 100%;
    }

    :deep(.rival-info h3) {
      max-width: none;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    :deep(.rival .source-image) {
      position: relative;
      grid-area: 2 / 1;
      width: auto;
      height: 100%;
      max-height: 272px;
    }
  }
}
</style>
