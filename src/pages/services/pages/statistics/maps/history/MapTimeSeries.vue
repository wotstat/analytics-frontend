<template>
  <TimeSeriesPanel
    :chart
    :legend
    :has-values
    :annotation-labels="hasAnnotationLabels"
    density="compact"
    marker-style="glow"
    :tooltip="split === null ? 'header' : 'floating'"
    :show-legend="split !== null"
    :format-value
    class="map-time-series">
    <template #header>
      <div class="metric-header">
        <slot name="header-before" />
        <MapMetricSelector v-model="slot" />
      </div>
    </template>

    <template #toolbar>
      <HistoryToolbarOptions
        v-model:step="step"
        v-model:average-window="averageWindow"
        :series="chart.series" />
    </template>

    <template #actions>
      <HistorySplitButton
        :model-value="split"
        :options="splitOptions"
        @update:model-value="requestedSplit = $event" />
      <HistoryAnnotationSettings :settings="annotations" :regions="filters.regions" />
    </template>

    <template v-if="split === null" #tooltip="{ ctx }">
      <HistoryValueTooltip :point="ctx.hit.datum" :value="formatValue(ctx.hit.datum.y)" />
    </template>

    <template #tooltip-header="{ ctx, horizontal }">
      <HistoryTooltipHeader :point="ctx.hit.datum" :horizontal />
    </template>

    <template v-if="split === 'team'" #legend-tooltip="{ item }">
      <div class="minimap-preview">
        <Minimap :tag="arenaTag" :game :gameplay :highlight-team="item.team" />
      </div>
    </template>

    <template v-if="!hasValues" #state>
      <HistoryQueryState :status :retry />
    </template>
  </TimeSeriesPanel>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import Minimap from '@/shared/game/components/minimap/Minimap.vue'
import type { GameVendor } from '@/shared/game/domain/wot'
import TimeSeriesPanel from '@/shared/ui/chart/timeSeries/panel/TimeSeriesPanel.vue'
import HistoryQueryState from '../../shared/history/HistoryQueryState.vue'
import HistoryAnnotationSettings from '../../shared/history/annotations/settings/HistoryAnnotationSettings.vue'
import HistoryToolbarOptions from '../../shared/history/period/HistoryToolbarOptions.vue'
import HistorySplitButton from '../../shared/history/split/HistorySplitButton.vue'
import type { HistoryAverageWindow, HistoryStep } from '../../shared/history/period/historyStep'
import HistoryValueTooltip from '../../shared/history/tooltip/HistoryValueTooltip.vue'
import HistoryTooltipHeader from '../../shared/history/tooltip/HistoryTooltipHeader.vue'
import type { MapFilters } from '../filters/mapFilters'
import MapMetricSelector from '../metrics/MapMetricSelector.vue'
import { mapMetrics, type MapMetricSlot } from '../metrics/catalog/mapMetrics'
import { useMapHistories } from './useMapHistories'

const props = defineProps<{
  filters: MapFilters
  beforeDay: string
  arenaTag: string
  game: GameVendor
  gameplay: string
  name: string
  minBattles: number
}>()
const slot = defineModel<MapMetricSlot>('slot', { required: true })
const step = defineModel<HistoryStep>('step', { required: true })
const averageWindow = defineModel<HistoryAverageWindow>('averageWindow', { required: true })
const requestedSplit = ref<'team' | null>(null)
const supportsDelta = computed(() => mapMetrics[slot.value.metric].delta === true)
const delta = computed(() => slot.value.delta === true)
const isSpawnBalance = computed(() => slot.value.metric === 'spawnBalance')
const splitOptions = computed(() =>
  supportsDelta.value && !delta.value && !isSpawnBalance.value ? [{ value: 'team', label: 'Разбить по командам' }] as const : [])
const split = computed(() => {
  if (isSpawnBalance.value) return delta.value ? null : 'team'
  return splitOptions.value.length ? requestedSplit.value : null
})
const { chart, legend, hasValues, status, retry, formatValue, annotations, hasAnnotationLabels } = useMapHistories(() => ({
  sources: [{
    tag: props.arenaTag,
    arenaTag: props.arenaTag,
    filters: props.filters,
    name: props.name,
    color: 'var(--blue-thin-color)',
    layout: { game: props.game, gameplay: props.gameplay },
  }],
  annotationRegions: props.filters.regions,
  beforeDay: props.beforeDay,
  minBattles: props.minBattles,
  slot: slot.value,
  delta: delta.value,
  byTeam: split.value === 'team',
  step: step.value,
  averageWindow: averageWindow.value,
}))
</script>

<style scoped lang="scss">
@use '../../shared/history/annotations/historyAnnotationStyles.scss' as *;

.map-time-series {
  @include history-chart-annotation-styles;
}

.minimap-preview {
  width: min(250px, calc(100vw - 32px));
}

.metric-header {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;

  @container time-series-panel (max-width: 600px) {
    :deep(.metric-trigger) {
      flex: 1;
    }
  }
}
</style>
