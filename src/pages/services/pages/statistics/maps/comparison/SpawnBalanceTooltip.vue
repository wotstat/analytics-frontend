<template>
  <div class="spawn-balance-tooltip" :class="`columns-${columns.length}`">
    <HistoryTooltipHeader :point="ctx.hit.datum" :horizontal="columns.length > 1" :game-version />
    <div class="columns" :style="{ '--column-count': columns.length }">
      <div v-for="(column, index) in columns" :key="index" class="column">
        <div class="teams">
          <span>1-я</span>
          <span>2-я</span>
        </div>
        <div v-for="row in column"
          :key="row.tag"
          class="row"
          :class="{ missing: row.value == null }">
          <span class="source">
            <span
              class="dot glow"
              :class="{ highlighted: row.highlighted }"
              :style="{ color: row.color }"></span>
            <span class="name">{{ row.name }}</span>
          </span>
          <template v-if="row.value != null">
            <b>{{ formatTeamRate(row.value) }}</b>
            <b>{{ formatTeamRate(row.point?.team2WinRate) }}</b>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import type { LegendItem } from '@/shared/ui/chart/legend/useLegend'
import type { TimeSeriesHit } from '@/shared/ui/chart/timeSeries/chart/TimeSeriesChart'
import { timeSeriesTooltipRows } from '@/shared/ui/chart/timeSeries/panel/timeSeriesTooltipRows'
import { splitTooltipRows } from '@/shared/ui/chart/tooltip/seriesTooltip'
import type { TooltipCtx } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/chartTooltip/ChartTooltip'
import HistoryTooltipHeader from '../../shared/history/tooltip/HistoryTooltipHeader.vue'
import type { MapHistoryPoint } from '../history/useMapHistoryData'
import { formatMapWinRate } from '../metrics/formatMapMetricValue'

const props = defineProps<{
  ctx: TooltipCtx<TimeSeriesHit<MapHistoryPoint>>
  sources: readonly LegendItem[]
  gameVersion?: string | null
}>()

const fitsTwoColumns = useMediaQuery('(min-width: 520px)')
const fitsThreeColumns = useMediaQuery('(min-width: 660px)')
const maxColumns = computed(() => {
  if (fitsThreeColumns.value) return 3
  return fitsTwoColumns.value ? 2 : 1
})
const columns = computed(() => splitTooltipRows(timeSeriesTooltipRows(props.ctx, props.sources), maxColumns.value))

function formatTeamRate(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return '—'
  return formatMapWinRate(value)
}
</script>

<style scoped lang="scss">
@use '@/shared/ui/chart/tooltip/seriesTooltipMarker.scss' as *;

.spawn-balance-tooltip {
  box-sizing: border-box;
  width: max-content;
  min-width: min(180px, calc(100vw - 40px));
  max-width: calc(100vw - 40px);
  max-height: 50vh;
  overflow-y: auto;
  padding: 8px 10px;
  font-size: 12px;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;

  &.columns-2 {
    width: min(480px, calc(100vw - 40px));
  }

  &.columns-3 {
    width: min(620px, calc(100vw - 40px));
  }

  .columns {
    display: grid;
    grid-template-columns: repeat(var(--column-count), minmax(0, 1fr));
    column-gap: 20px;
    margin-top: 6px;
  }

  .column {
    display: grid;
    grid-template-columns: minmax(0, 1fr) repeat(2, max-content);
    align-content: start;
    column-gap: 8px;
  }

  .row,
  .teams {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    align-items: center;
    column-gap: inherit;
  }

  .teams {
    color: rgba(255, 255, 255, 0.55);
    font-size: 11px;
    text-align: right;
    white-space: nowrap;

    span:first-child {
      grid-column: 2;
    }
  }

  .row {
    &.missing {
      color: rgba(255, 255, 255, 0.5);
    }

    b {
      color: white;
      text-align: right;
      white-space: nowrap;
    }
  }

  .source {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .dot {
    @include series-tooltip-marker;
  }

  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
