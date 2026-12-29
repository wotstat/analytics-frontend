<template>
  <div v-if="labels.length" class="chart" :class="{ single: count === 1 }">
    <ChartView :chart class="history" />
    <AchievementChartLabels v-if="count <= 2" :chart :labels />
  </div>
  <div v-else class="empty">По выбранным фильтрам нет данных</div>
</template>

<script setup lang="ts">
import ChartView from '@/shared/uiKit/chart/universalChart/UniversalChart.vue'
import type { MetaHistoryOptions } from '../../../../vehicles/meta/compare/chart/MetaHistoryChart'
import AchievementChartLabels from './AchievementChartLabels.vue'
import { achievementChart, type AchievementLine } from './AchievementChart'

const props = defineProps<{
  lines: AchievementLine[]
  count: number
  until: number
  options: MetaHistoryOptions
}>()
const { chart, labels } = achievementChart(props.lines, props.until, props.options)
</script>

<style scoped lang="scss">
.empty {
  display: grid;
  place-items: center;
  font-size: 34px;
  color: #c3cada;
}

.chart {
  display: flex;
  gap: 22px;

  .history {
    position: relative;
    flex: 1;
    min-width: 0;
    background: linear-gradient(90deg, #ffffff18 1.5px, transparent 1.5px) 0 0 / calc(100% / 7) 100%;
    border-right: 1px solid #ffffff15;
  }

  :deep(.line) {
    stroke-width: 4.25px;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  &.single :deep(.line) { stroke-width: 3.5px; }
  .history :deep(.line.primary) { stroke-width: 5px; }

  :deep(.line.muted) {
    opacity: .48;
    stroke-width: 2.7px;
  }
}
</style>
