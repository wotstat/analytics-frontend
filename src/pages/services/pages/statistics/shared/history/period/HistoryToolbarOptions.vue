<template>
  <ToolbarOptions v-model="step" :options="stepOptions" />
  <HistoryAverageOptions v-model="averageWindow" :show-hint />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ToolbarOptions from '@/shared/ui/chart/timeSeries/toolbar/options/ToolbarOptions.vue'
import type { ToolbarOption } from '@/shared/ui/chart/timeSeries/toolbar/options/toolbarOptions'
import type { TimeSeries, TimeSeriesPoint } from '@/shared/ui/chart/timeSeries/chart/timeSeries'
import { smoothingNoiseThreshold, timeSeriesNoiseScore } from '@/shared/ui/chart/timeSeries/utils/timeSeriesNoise'
import HistoryAverageOptions from './HistoryAverageOptions.vue'
import type { HistoryAverageWindow, HistoryStep } from './historyStep'

const props = defineProps<{ series: readonly TimeSeries[] }>()
const step = defineModel<HistoryStep>('step', { required: true })
const averageWindow = defineModel<HistoryAverageWindow>('averageWindow', { required: true })

const stepOptions = [
  { value: 'day', label: 'День' },
  { value: 'week', label: 'Неделя' },
  { value: 'month', label: 'Месяц' },
] as const satisfies readonly ToolbarOption<HistoryStep>[]

const noisyPoints = new WeakMap<readonly (TimeSeriesPoint | null)[], boolean>()

function isNoisy(points: readonly (TimeSeriesPoint | null)[]) {
  const cached = noisyPoints.get(points)
  if (cached !== undefined) return cached

  const score = timeSeriesNoiseScore(points)
  const noisy = score !== null && score >= smoothingNoiseThreshold
  noisyPoints.set(points, noisy)
  return noisy
}

const showHint = computed(() => {
  if (averageWindow.value !== null) return false
  return props.series.some(({ enabled, points, area }) => {
    if (enabled === false) return false
    return isNoisy(points) || (area !== undefined && isNoisy(area))
  })
})
</script>
