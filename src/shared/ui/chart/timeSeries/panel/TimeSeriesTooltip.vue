<template>
  <SeriesTooltip
    :items="rows"
    :format-value="(value, row) => formatValue(value, ctx, row.point)"
    :marker-style>
    <template v-if="$slots.header" #header="layout">
      <slot name="header" v-bind="layout" :ctx />
    </template>
  </SeriesTooltip>
</template>

<script setup lang="ts" generic="TPoint extends TimeSeriesPoint, TItem extends LegendItem">
import { computed } from 'vue'
import type { TooltipCtx } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/chartTooltip/ChartTooltip'
import type { TimeSeriesHit } from '../chart/TimeSeriesChart'
import type { TimeSeriesPoint } from '../chart/timeSeries'
import type { LegendItem } from '../../legend/useLegend'
import type { MarkerStyle } from '../../utils/markerStyle'
import SeriesTooltip from '../../tooltip/SeriesTooltip.vue'
import { timeSeriesTooltipRows } from './timeSeriesTooltipRows'

const props = defineProps<{
  ctx: TooltipCtx<TimeSeriesHit<TPoint>>
  sources: readonly TItem[]
  formatValue: (value: number, ctx: TooltipCtx<TimeSeriesHit<TPoint>>, point?: TPoint) => string
  markerStyle?: MarkerStyle
}>()

const rows = computed(() => timeSeriesTooltipRows(props.ctx, props.sources))
</script>
