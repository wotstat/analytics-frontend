<template>
  <ChartView :chart class="meta-history-chart" :class="{ 'single-series': series.length === 1 }" />
</template>

<script setup lang="ts">
import { markRaw } from 'vue'
import ChartView from '@/shared/uiKit/chart/universalChart/UniversalChart.vue'
import { StatisticsHistoryChart, type StatisticsMetaSeries } from './StatisticsHistoryChart'

const props = defineProps<{ series: StatisticsMetaSeries[], from: number, until: number, formatValue: (value: number, step: number) => string }>()
const chart = markRaw(new StatisticsHistoryChart(props.series, props.from, props.until, props.formatValue))
</script>

<style scoped lang="scss">
.meta-history-chart {
  width: 100%;
  height: 100%;
  pointer-events: none;

  :deep(.label) {
    fill: #cbd3e2;
    font-size: 20px;
    font-family: Arial, sans-serif;
  }

  :deep(.meta-grid-y .tick) {
    stroke: #ffffff1c;
    stroke-width: 1;
  }

  :deep(.meta-grid-x .tick) {
    stroke: #ffffff12;
    stroke-width: 1;
  }

  :deep(.meta-history-line .line) {
    stroke-width: 2.3px;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  :deep(.meta-history-line .area) {
    fill: currentColor;
    opacity: 0.18;
  }

  &.single-series :deep(.meta-history-line .line:not(.line-top, .line-bottom)) {
    stroke-width: 3px;
  }

  :deep(.meta-history-line .line-top),
  :deep(.meta-history-line .line-bottom) {
    stroke-width: 1.25px;
  }
}
</style>
