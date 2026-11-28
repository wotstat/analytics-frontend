<template>
  <div class="history-tooltip">
    <div class="tooltip-value"><b>{{ value }}</b></div>
    <div class="tooltip-date">
      <template v-if="point.step === 'day'">
        {{ formatStatisticsDay(point.periodStart) }} ·
        <span class="weekday">{{ formatHistoryWeekday(point.periodStart) }}</span>
      </template>
      <template v-else>
        {{ formatHistoryPeriod(point.periodStart, point.periodEnd, point.step) }}
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatHistoryPeriod, formatHistoryWeekday, formatStatisticsDay, type HistoryTooltipPeriod } from './utils/formatHistoryPeriod'

defineProps<{ point: HistoryTooltipPeriod, value: string }>()
</script>

<style scoped lang="scss">
.history-tooltip {
  text-align: center;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  pointer-events: none;
  padding-bottom: 3px;

  .tooltip-value {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 8px;

    b {
      color: white;
      font-size: 20px;
      line-height: 20px;
    }
  }

  .tooltip-date {
    color: rgba(255, 255, 255, 0.5);
    font-size: 11px;
    line-height: 1;
    margin-top: 3px;

    .weekday {
      display: inline-block;
      width: 2ch;
    }
  }
}
</style>
