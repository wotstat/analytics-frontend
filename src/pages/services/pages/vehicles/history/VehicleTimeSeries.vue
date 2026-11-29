<template>
  <TimeSeriesPanel
    :chart
    :legend
    :has-values="hasValues"
    density="compact"
    marker-style="glow"
    :tooltip="split === null ? 'header' : 'floating'"
    :show-legend="split !== null"
    :annotation-labels="annotations.length > 0"
    :format-value="(value, ctx) => formatSlotValue(ctx.hit.datum.slot, value)"
    class="vehicle-time-series">

    <template #header>
      <div class="metric-header">
        <slot name="header-before" />
        <VehicleMetricSelector v-model="slot" />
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
      <HistoryAnnotationSettings :settings="annotationOptions" :regions="filters.regions" />
    </template>

    <template v-if="split === null" #tooltip="{ ctx }">
      <HistoryValueTooltip
        :point="ctx.hit.datum"
        :value="formatSlotValue(ctx.hit.datum.slot, ctx.hit.datum.y)" />
    </template>

    <template #tooltip-header="{ ctx, horizontal }">
      <HistoryTooltipHeader :point="ctx.hit.datum" :horizontal />
    </template>

    <template v-if="history.status === loading || isErrorStatus(history.status) || !hasValues" #state>
      <HistoryQueryState :status="history.status" :retry="() => retry('vehicle')" />
    </template>
  </TimeSeriesPanel>
</template>

<script setup lang="ts">
import { computed, markRaw, ref, watch } from 'vue'
import { isErrorStatus, loading, success, type Status } from '@/db'
import TimeSeriesPanel from '@/shared/ui/chart/timeSeries/panel/TimeSeriesPanel.vue'
import { useLegend } from '@/shared/ui/chart/legend/useLegend'
import type { VehicleFilters } from '../filters/types'
import type { Slot } from '../metrics/catalog/vehicleMetrics.ts'
import { formatSlotValue } from '../metrics/utils/formatMetricValue.ts'
import { useVehicleHistories } from './useVehicleHistories'
import { VehicleHistoryChart } from './VehicleHistoryChart'
import type { VehicleHistoryPeriod, VehicleHistorySeries } from '../shared/types'
import type { HistoryAverageWindow, HistoryStep } from '../../shared/history/period/historyStep'
import HistoryToolbarOptions from '../../shared/history/period/HistoryToolbarOptions.vue'
import HistoryAnnotationSettings from '../../shared/history/annotations/settings/HistoryAnnotationSettings.vue'
import HistorySplitButton from '../../shared/history/split/HistorySplitButton.vue'
import { useHistoryAnnotationSettings } from '../../shared/history/annotations/settings/useHistoryAnnotationSettings'
import { useGameVersionAnnotations } from '../../shared/history/annotations/gameVersionAnnotations'
import { useHistoryEventAnnotations } from '../../shared/history/annotations/events/useHistoryEventAnnotations'
import { useHistoryEventStyles } from '../../shared/history/annotations/events/useHistoryEventStyles'
import { applyHistoryFilters, hasHistoryValues } from './historyValues'
import { historySplitName, historySplitOptions, orderHistorySplitKeys, type VehicleHistorySplit } from './split/historySplit'
import { historySplitSeriesColor } from './split/seriesColors'
import VehicleMetricSelector from '../metrics/VehicleMetricSelector.vue'
import type { VehicleSelection } from '../shared/vehicleGrouping'
import HistoryTooltipHeader from '../../shared/history/tooltip/HistoryTooltipHeader.vue'
import HistoryValueTooltip from '../../shared/history/tooltip/HistoryValueTooltip.vue'
import HistoryQueryState from '../../shared/history/HistoryQueryState.vue'
import { availableSlots } from '../metrics/catalog/vehicleMetrics'

useHistoryEventStyles()

const props = defineProps<{
  selection: VehicleSelection
  name: string
  filters: VehicleFilters
  beforeDay: string
  fromDay: string | null
  minBattles: number
  minPlayers: number
}>()

const slot = defineModel<Slot>('slot', { required: true })
const step = defineModel<HistoryStep>('step', { required: true })
const averageWindow = defineModel<HistoryAverageWindow>('averageWindow', { required: true })
const requestedSplit = ref<VehicleHistorySplit | null>(null)
const metricHistory = computed(() => availableSlots[slot.value].history)
const splitOptions = computed(() => historySplitOptions.filter(option => metricHistory.value.splits.includes(option.value)))
const split = computed(() => requestedSplit.value && metricHistory.value.splits.includes(requestedSplit.value) ? requestedSplit.value : null)
const annotationOptions = useHistoryAnnotationSettings()
const { annotations: versionAnnotations } = useGameVersionAnnotations(
  annotationOptions.versions, computed(() => props.filters.regions))
const eventAnnotations = useHistoryEventAnnotations(annotationOptions.enabledEvents, computed(() => props.filters.regions))
const annotations = computed(() => [...versionAnnotations.value, ...eventAnnotations.value])

type SplitSource = { tag: string, name: string, color: string }

const { states, retry } = useVehicleHistories(() => [{
  tag: 'vehicle', filters: props.filters, selection: props.selection, split: split.value,
}], { beforeDay: props.beforeDay, step, slot })
const history = computed<{ status: Status, data: VehicleHistoryPeriod[] }>(() =>
  states.get('vehicle') ?? { status: loading, data: [] })

const splitSources = computed<SplitSource[]>(() => {
  const activeSplit = split.value
  if (activeSplit === null) return []

  const keys = orderHistorySplitKeys(activeSplit,
    [...new Set(history.value.data.flatMap(row => row.splitKey ? [row.splitKey] : []))])

  return keys.map((key, index) => ({
    tag: key,
    name: historySplitName(activeSplit, key),
    color: historySplitSeriesColor(activeSplit, key, index),
  }))
})

const legendItems = computed(() => split.value === null
  ? [{ tag: 'vehicle', name: props.name, color: 'var(--blue-thin-color)' }]
  : splitSources.value)
const legend = useLegend(legendItems)
const chart = markRaw(new VehicleHistoryChart(legend.highlightSync))

const histories = computed<VehicleHistorySeries[]>(() => {
  if (split.value === null) {
    return [{
      tag: 'vehicle',
      history: applyHistoryFilters(history.value.data, slot.value, props, step.value, props.fromDay),
    }]
  }

  return splitSources.value.map(source => ({
    tag: source.tag,
    history: applyHistoryFilters(history.value.data.filter(row => row.splitKey === source.tag),
      slot.value, props, step.value, props.fromDay),
  }))
})

const hasValues = computed(() => history.value.status === success &&
  histories.value.some(source => legend.isEnabled(source) && hasHistoryValues(source.history, slot.value)))

watch(legend.enabledTags, tags => chart.setEnabledSeries(tags), { immediate: true })
watch(averageWindow, window => chart.setHistoryAverage(window), { immediate: true })
watch([histories, slot, step, () => props.beforeDay], ([items, slot, step, beforeDay]) => {
  chart.setHistories(items, slot, beforeDay, step)
}, { immediate: true })

watch(annotations, value => chart.setHistoryAnnotations(value), { immediate: true })
watch([annotationOptions.showWotstatOutages, metricHistory], ([visible, history]) => chart.setOutagesVisible(visible && history.outages), { immediate: true })
</script>

<style lang="scss" scoped>
@use '../../shared/history/annotations/historyAnnotationStyles.scss' as *;

.vehicle-time-series {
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

  @include history-chart-annotation-styles;
}
</style>
