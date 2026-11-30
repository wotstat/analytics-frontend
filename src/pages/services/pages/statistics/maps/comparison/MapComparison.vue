<template>
  <section class="map-comparison"
    :class="{
      'highlight-areas': showBalanceTeams && enabledMapCount === 1,
      'show-area-lines': showAreaLines,
      'show-area-lines-on-hover': allowAreaLines,
    }"
    :style="{ '--time-series-area-line-strength': areaLineStrength }">
    <TimeSeriesPanel
      :chart
      :legend
      :has-values
      :format-value
      :annotation-labels="hasAnnotationLabels"
      marker-style="glow"
      color-editable
      removable
      @color-change="(item, color) => emit('colorChange', item.tag, color)"
      @remove="item => emit('remove', item.tag)"
      @series-click="handleComparisonSeriesClick(legend, $event)">
      <template #header>
        <h2>Сравнение <span v-if="sources.length">{{ sources.length }}</span></h2>
        <MapMetricSelector v-model="metric" class="metric-selector" />
      </template>

      <template #toolbar>
        <HistoryToolbarOptions
          v-model:step="step"
          v-model:average-window="averageWindow"
          :chart />
      </template>

      <template #actions>
        <HistoryAnnotationSettings :settings="annotations" :regions="annotationRegions" />
      </template>

      <template v-if="showBalanceTeams" #tooltip="{ ctx }">
        <SpawnBalanceTooltip
          :ctx
          :sources="legend.enabled.value"
          :game-version="versionForPeriod(ctx.hit.datum.periodEnd)" />
      </template>

      <template #tooltip-header="{ ctx, horizontal }">
        <HistoryTooltipHeader
          :point="ctx.hit.datum"
          :horizontal
          :game-version="versionForPeriod(ctx.hit.datum.periodEnd)" />
      </template>

      <template v-if="!hasValues" #state>
        <template v-if="!sources.length">
          <b class="empty-heading">Сравните карты на одном графике</b>
          <span>Нажмите «+» в таблице или в раскрытом графике.</span>
        </template>
        <span v-else>{{ emptyMessage }}</span>
      </template>

      <template #legend-actions>
        <ToolbarButton :icon="ResetIcon" class="reset" @click="emit('clear')" />
      </template>

      <template #details>
        <div v-for="source in failedSources" :key="source.tag" class="source-error">
          <span>{{ source.name }}: не удалось загрузить историю.</span>
          <button type="button" @click="retrySource(source.tag)">Повторить</button>
        </div>
        <div v-for="source in unavailableSources" :key="source.tag" class="source-error">
          <span>{{ source.name }}: не удалось восстановить данные сравнения.</span>
        </div>
        <div v-if="emptySources.length" class="caption">
          Нет данных: {{emptySources.map(source => source.name).join(', ')}}
        </div>
      </template>
    </TimeSeriesPanel>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { isErrorStatus, loading, success } from '@/db'
import ResetIcon from '@/assets/icons/reset.svg'
import TimeSeriesPanel from '@/shared/ui/chart/timeSeries/panel/TimeSeriesPanel.vue'
import type { InteractionTag } from '@/shared/uiKit/chart/universalChart/interaction/core/InteractionSource'
import { handleComparisonSeriesClick } from '../../shared/comparison/comparisonSeriesClick'
import ToolbarButton from '@/shared/ui/toolbarButton/ToolbarButton.vue'
import HistoryAnnotationSettings from '../../shared/history/annotations/settings/HistoryAnnotationSettings.vue'
import type { HistoryAnnotationState } from '../../shared/history/annotations/settings/useHistoryAnnotationSettings'
import HistoryToolbarOptions from '../../shared/history/period/HistoryToolbarOptions.vue'
import type { HistoryAverageWindow, HistoryStep } from '../../shared/history/period/historyStep'
import HistoryTooltipHeader from '../../shared/history/tooltip/HistoryTooltipHeader.vue'
import type { MapFilters } from '../filters/mapFilters'
import { useMapHistories } from '../history/useMapHistories'
import MapMetricSelector from '../metrics/MapMetricSelector.vue'
import type { MapMetricSlot } from '../metrics/catalog/mapMetrics'
import type { MapComparisonSource } from './utils/resolveMapSource'
import SpawnBalanceTooltip from './SpawnBalanceTooltip.vue'

const props = defineProps<{ sources: readonly MapComparisonSource[], filters: MapFilters, beforeDay: string, minBattles: number }>()
const emit = defineEmits<{
  colorChange: [tag: string, color: string]
  visibilityChange: [tags: ReadonlySet<string>]
  remove: [tag: string]
  clear: []
}>()

const metric = defineModel<MapMetricSlot>('metric', { required: true })
const showBalanceTeams = computed(() => metric.value.metric === 'spawnBalance' && !metric.value.delta)
const step = defineModel<HistoryStep>('step', { required: true })
const averageWindow = defineModel<HistoryAverageWindow>('averageWindow', { required: true })
const annotationSettings = defineModel<HistoryAnnotationState>('annotations', { required: true })
const annotationRegions = computed(() => {
  if (!props.sources.length) return props.filters.regions
  return [...new Set(props.sources.flatMap(source => source.filters.regions))]
})
const disabledTags = computed<ReadonlySet<InteractionTag>>({
  get: () => new Set(props.sources.filter(source => !source.enabled).map(source => source.tag)),
  set: tags => emit('visibilityChange', new Set([...tags].filter((tag): tag is string => typeof tag === 'string'))),
})
const { chart, legend, histories, hasValues, status, retrySource, formatValue, annotations, hasAnnotationLabels, versionForPeriod } = useMapHistories(() => ({
  sources: props.sources.map(source => ({ ...source, loading: source.resolution === 'loading' })),
  annotationRegions: annotationRegions.value,
  beforeDay: props.beforeDay,
  minBattles: props.minBattles,
  slot: metric.value,
  delta: metric.value.delta === true,
  step: step.value,
  averageWindow: averageWindow.value,
}), { annotationSettings, disabledTags, includeTooltipVersion: true, areaHoverDebounce: 10 })
const enabledMapCount = computed(() => legend.enabled.value.length)
const fullOutlineMapCount = 5
const hiddenOutlineMapCount = 10
const areaLineStrength = computed(() => {
  const remaining = hiddenOutlineMapCount - enabledMapCount.value
  const fadeRange = hiddenOutlineMapCount - fullOutlineMapCount
  return Math.max(0, Math.min(1, remaining / fadeRange))
})
const allowAreaLines = computed(() => showBalanceTeams.value && (chart.noiseScore.value ?? 0) < 0.04)
const showAreaLines = computed(() => allowAreaLines.value && enabledMapCount.value > 0 && areaLineStrength.value > 0)

const emptyMessage = computed(() => {
  if (status.value === loading || props.sources.some(source => source.resolution === 'loading')) return 'Загрузка истории…'
  if (!enabledMapCount.value) return 'Включите источники в легенде'
  return 'По выбранным фильтрам нет данных для отображения'
})
const unavailableSources = computed(() => props.sources.filter(source => source.resolution === 'missing' || source.resolution === 'error'))
const failedSources = computed(() => props.sources.filter(source => isErrorStatus(histories.value.get(source.tag)?.status ?? loading)))
const emptySources = computed(() => props.sources.filter(source => {
  const history = histories.value.get(source.tag)
  return history?.status === success && !history.lines.some(line => line.points.some(point => point !== null))
}))
</script>

<style scoped lang="scss">
@use '../../shared/comparison/comparisonPanel.scss' as *;
@use '../../shared/history/annotations/historyAnnotationStyles.scss' as *;

.map-comparison {
  @include comparison-panel;
  @include history-chart-annotation-styles;

  :deep(g.time-series-area) {
    transition: opacity 0.18s ease;
  }

  &.show-area-lines-on-hover :deep(path.time-series-area.area.highlighted ~ path.time-series-area.line) {
    display: inline;
    stroke-opacity: 1;
  }

  &:not(.highlight-areas) :deep(.time-series-panel:has(.time-series-area.highlighted)) {
    g.time-series-area:not(:has(> .highlighted)) {
      opacity: 0.25;
    }
  }
}
</style>
