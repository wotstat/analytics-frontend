<template>
  <section class="time-series-panel" :class="{ compact: density === 'compact', 'with-annotations': annotationLabels }">

    <HeaderTooltip v-if="density === 'compact' || tooltip === 'header'"
      :ctx="tooltip === 'header' ? chart.tooltipCtx.value : null" class="panel-header">
      <template #left>
        <slot name="header" />
      </template>
      <template #right>
        <ChartToolbar :density>
          <slot name="toolbar" />
          <ToolbarGroup v-if="$slots.actions" class="actions">
            <slot name="actions" />
          </ToolbarGroup>
        </ChartToolbar>
      </template>
      <template #tooltip="{ ctx }">
        <slot name="tooltip" :ctx>
          <TimeSeriesTooltip :ctx :sources="legend.enabled.value" :format-value :marker-style="resolvedMarkerStyle">
            <template v-if="$slots['tooltip-header']" #header="context">
              <slot name="tooltip-header" v-bind="context" />
            </template>
          </TimeSeriesTooltip>
        </slot>
      </template>
    </HeaderTooltip>

    <ChartToolbar v-else :density class="panel-header">
      <template v-if="$slots.header" #left>
        <slot name="header" />
      </template>
      <slot name="toolbar" />
      <ToolbarGroup v-if="$slots.actions" class="actions">
        <slot name="actions" />
      </ToolbarGroup>
    </ChartToolbar>

    <div class="panel-content">
      <div class="chart-body">
        <UniversalChartComponent v-show="hasValues" :chart />
        <div v-if="$slots.state" class="chart-state">
          <slot name="state" />
        </div>
      </div>
      <div v-if="hasLegend || $slots.details || $slots['legend-actions']" class="panel-details">
        <div v-if="hasLegend" class="legend-row">
          <Legend
            :legend
            toggleable
            :highlightable="legend.items.value.length > 1"
            :color-editable
            :removable
            :marker-style="resolvedMarkerStyle"
            :tooltip-placement="legendTooltipPlacement"
            @color-change="(item, color) => emit('colorChange', item, color)"
            @remove="item => emit('remove', item)">
            <template v-if="$slots['legend-tooltip']" #tooltip="context">
              <slot name="legend-tooltip" v-bind="context" />
            </template>
          </Legend>
          <slot name="legend-actions" />
        </div>
        <slot name="details" />
      </div>
    </div>

    <FloatingTooltip v-if="tooltip === 'floating'"
      :ctx="chart.tooltipCtx.value"
      anchor="pivot-x"
      :class="tooltipClass"
      :placement="['top-float', 'bottom-float']"
      :offset="{ top: 28, bottom: annotationLabels ? 40 : 12 }">
      <template #default="{ ctx }">
        <slot name="tooltip" :ctx>
          <TimeSeriesTooltip :ctx :sources="legend.enabled.value" :format-value :marker-style="resolvedMarkerStyle">
            <template v-if="$slots['tooltip-header']" #header="context">
              <slot name="tooltip-header" v-bind="context" />
            </template>
          </TimeSeriesTooltip>
        </slot>
      </template>
    </FloatingTooltip>
  </section>
</template>

<script setup lang="ts" generic="TPoint extends TimeSeriesPoint, TItem extends LegendItem & { tag: string }">
import { computed, watch } from 'vue'
import type { TooltipCtx } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/chartTooltip/ChartTooltip'
import type { ClickInteractionEvent } from '@/shared/uiKit/chart/universalChart/interaction/baseInteractionController/BaseInteractionController'
import UniversalChartComponent from '@/shared/uiKit/chart/universalChart/UniversalChart.vue'
import type { PlacementParam } from '@/shared/uiKit/popover/utils'
import type { TimeSeriesChart, TimeSeriesHit } from '../chart/TimeSeriesChart'
import type { TimeSeriesPoint } from '../chart/timeSeries'
import type { LegendItem, LegendModel } from '../../legend/useLegend'
import { resolveMarkerStyle, type MarkerStyle } from '../../utils/markerStyle'
import ChartToolbar from '../toolbar/layout/ChartToolbar.vue'
import ToolbarGroup from '../toolbar/layout/ToolbarGroup.vue'
import HeaderTooltip from '../../tooltip/HeaderTooltip.vue'
import FloatingTooltip from '../../tooltip/FloatingTooltip.vue'
import TimeSeriesTooltip from './TimeSeriesTooltip.vue'
import Legend from '../../legend/Legend.vue'

const props = withDefaults(defineProps<{
  chart: TimeSeriesChart<TPoint>
  legend: LegendModel<TItem>
  hasValues: boolean
  formatValue: (value: number, ctx: TooltipCtx<TimeSeriesHit<TPoint>>, point?: TPoint) => string
  density?: 'standard' | 'compact'
  tooltip?: 'header' | 'floating'
  tooltipClass?: string
  showLegend?: boolean
  legendTooltipPlacement?: PlacementParam
  colorEditable?: boolean
  removable?: boolean
  annotationLabels?: boolean
  markerStyle?: MarkerStyle
}>(), {
  density: 'standard',
  tooltip: 'floating',
  showLegend: true,
})

const emit = defineEmits<{
  colorChange: [item: TItem, color: string]
  remove: [item: TItem]
  seriesClick: [payload: { tag: string, event: ClickInteractionEvent }]
}>()

const hasLegend = computed(() => props.showLegend && props.legend.items.value.length > 0)
const resolvedMarkerStyle = computed(() => resolveMarkerStyle(props.markerStyle, props.legend.items.value.length))

watch([() => props.chart, () => props.legend.items.value.map(item => ({ tag: item.tag, color: item.color }))],
  ([chart, colors]) => chart.setSeriesColors(colors),
  { immediate: true })

watch(() => props.chart, (chart, _, onCleanup) => {
  onCleanup(chart.onSeriesClick.on(payload => emit('seriesClick', payload)))
}, { immediate: true })
</script>

<style scoped lang="scss">
@use '../chart/timeSeriesChart.scss' as *;
@use '../annotations/timeSeriesAnnotations.scss' as *;

.time-series-panel {
  --time-series-legend-height: 21px;
  --time-series-gap: 12px;
  --time-series-height: calc(clamp(300px, 45vw, 400px) - var(--time-series-legend-height) - var(--time-series-gap));
  container: time-series-panel chart-toolbar / inline-size;
  min-width: 0;

  .panel-content {
    display: flex;
    flex-direction: column;
    gap: var(--time-series-gap);
    margin-top: 12px;
  }

  .chart-body {
    position: relative;
    flex-shrink: 0;
    height: var(--time-series-height);

    .chart-container {
      width: 100%;
      height: 100%;
    }
  }

  .chart-state {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    text-align: center;
    color: rgba(255, 255, 255, 0.45);
    padding: 20px;
  }

  .panel-details {
    min-height: var(--time-series-legend-height);
    overflow-wrap: anywhere;
  }

  .legend-row {
    display: flex;
    align-items: flex-end;
    gap: 10px;

    .legend {
      flex: 1;
      min-width: 0;
    }
  }

  &.compact {
    --time-series-legend-height: 0px;
    --time-series-gap: 10px;
    --time-series-height: clamp(250px, 45vw, 320px);

    // В Safari тулбар дёргается при раскрытии строки, если панель отрисовывается без отдельного слоя.
    transform: translateZ(0);

    .panel-header {
      padding-bottom: 3px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      margin-bottom: 2px;

      :deep(.items) {
        min-height: 38px;
      }
    }

    .panel-content {
      margin-top: 0;
    }

    .chart-state {
      gap: 16px;
      color: rgba(255, 255, 255, 0.55);
      padding: 0;
    }
  }

  .panel-header {
    :deep(.items > .left:empty) {
      display: none;
    }

    :deep(.items) {
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    :deep(.left),
    :deep(.right) {
      min-width: 0;
      max-width: 100%;
    }

    :deep(.center) {
      display: none;
    }

    :deep(.items > .right) {
      margin-left: auto;

      > .chart-toolbar {
        // В шапке адаптивность тулбара зависит от ширины всей панели.
        container: none;
      }
    }
  }

  @container time-series-panel (max-width: 600px) {
    .panel-header {

      :deep(.items > .left),
      :deep(.items > .right) {
        flex: 1 1 100%;
        margin-left: 0;
      }
    }

    .chart-state {
      padding: 12px;
    }
  }

  :deep(.universal-chart-root) {
    @include time-series-chart;
    @include time-series-annotations;
  }

  &.with-annotations :deep(.grid) {
    opacity: 0.1;
  }
}
</style>
