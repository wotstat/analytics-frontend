<template>
  <ToolbarOptions v-model="step" :options="stepOptions" />
  <HistoryAverageOptions v-model="averageWindow" :show-hint />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ToolbarOptions from '@/shared/ui/chart/timeSeries/toolbar/options/ToolbarOptions.vue'
import type { ToolbarOption } from '@/shared/ui/chart/timeSeries/toolbar/options/toolbarOptions'
import type { TimeSeriesChart } from '@/shared/ui/chart/timeSeries/chart/TimeSeriesChart'
import { smoothingNoiseThreshold } from '@/shared/ui/chart/timeSeries/utils/timeSeriesNoise'
import HistoryAverageOptions from './HistoryAverageOptions.vue'
import type { HistoryAverageWindow, HistoryStep } from './historyStep'

const props = defineProps<{ chart: Pick<TimeSeriesChart, 'noiseScore'> }>()
const step = defineModel<HistoryStep>('step', { required: true })
const averageWindow = defineModel<HistoryAverageWindow>('averageWindow', { required: true })

const stepOptions = [
  { value: 'day', label: 'День' },
  { value: 'week', label: 'Неделя' },
  { value: 'month', label: 'Месяц' },
] as const satisfies readonly ToolbarOption<HistoryStep>[]

const showHint = computed(() =>
  averageWindow.value === null && (props.chart.noiseScore.value ?? 0) >= smoothingNoiseThreshold)
</script>
