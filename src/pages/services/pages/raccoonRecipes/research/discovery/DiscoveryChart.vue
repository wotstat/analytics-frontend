<template>
  <div class="details">
    <span>{{ longDate.format(selected.date) }} · <b>+{{ number.format(selected.count) }}</b></span>
    <span>Всего {{ number.format(selected.total) }}</span>
  </div>
  <UniversalChartComponent class="discovery-chart" :chart />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { globalChartRenderManagerSteps4 } from '@/shared/ui/chart/VueChartRenderManager'
import { UniversalChart } from '@/shared/uiKit/chart/universalChart/UniversalChart'
import UniversalChartComponent from '@/shared/uiKit/chart/universalChart/UniversalChart.vue'
import { InteractionController } from '@/shared/uiKit/chart/universalChart/interaction/composable/InteractionController'
import { VerticalArea } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/areas/VerticalArea'
import { Highlight } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/highlight/Highlight'
import { AutoLabels } from '@/shared/uiKit/chart/universalChart/labels/autoLabels/AutoLabels'
import { labelCandidates } from '@/shared/uiKit/chart/universalChart/labels/autoLabels/generators/labelCandidates'
import { PlotAreaBorder } from '@/shared/uiKit/chart/universalChart/plot/axis/PlotAreaBorder'
import { Bar } from '@/shared/uiKit/chart/universalChart/plot/bar/Bar'
import { TicksByLabels } from '@/shared/uiKit/chart/universalChart/ticks/TicksByLabels'

type Day = { date: number, count: number, total: number }

const props = defineProps<{ days: readonly Day[] }>()
const number = new Intl.NumberFormat('ru-RU')
const longDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const shortDate = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
const selectedIndex = ref<number>()
const selected = computed(() => props.days[selectedIndex.value ?? -1] ?? props.days.at(-1)!)

const chart = new UniversalChart({
  layoutVariant: 'vertical',
  renderManager: globalChartRenderManagerSteps4,
  minLayoutSize: { top: 8, right: 4 },
})
const dates = new AutoLabels('horizontal', { values: [] })
const counts = new AutoLabels('vertical', { values: [] })
const bars = new Bar({
  interactionTag: 'discoveries',
  strategy: { type: 'grouped', padding: 0.24, maxWidth: 32, radius: { top: 3 } },
})

// После касания оставляем выбранный день, по умолчанию показываем сегодняшний.
let pinned: number
const selection = bars.interaction.contains({ hitArea: 'vertical', groupGaps: 'nearest' }).withInput({
  isTouch: false,
  resolve: space => space.chartToLayout({ x: pinned + 0.5, y: 0 }),
})
const interactions = new InteractionController()
  .addComponent(new VerticalArea({ selection, geometry: 'category' }))
  .addComponent(new Highlight({ selection, class: 'highlighted' }))
  .addComponent({
    renderInteraction: frame => {
      const index = frame.resolve(selection)[0]?.categoryIndex
      if (frame.input.pointer?.isTouch && index !== undefined) pinned = index
      selectedIndex.value = index
    },
    onClick: event => {
      if (!event.isTouch) return false
      pinned = event.frame.resolve(selection)[0]?.categoryIndex ?? pinned
      return true
    },
  })

chart
  .addSlot('bottom', dates, 'labels')
  .addSlot('left', counts, 'labels')
  .addPlot(new TicksByLabels(counts), 'ticks')
  .addPlot(new PlotAreaBorder({ bottom: 'space' }), 'ticks')
  .addPlot(bars, 'plot')
  .addPlot(interactions)

watch(() => props.days, days => {
  pinned = days.length - 1
  dates.updateOptions({
    from: 0,
    to: days.length - 1,
    values: labelCandidates({ step: [1, 2, 3, 4, 5, 7] }),
    strategy: { type: 'cell', size: 1, flow: true },
    labelForValue: index => shortDate.format(days[index].date),
    labelOffset: 8,
    padding: 8,
  })

  const values = days.map(day => day.count)
  const peak = Math.max(1, ...values)
  const step = 10 ** Math.floor(Math.log10(peak))
  const maxY = Math.ceil(peak / step) * step

  counts.updateOptions({
    values: [{ values: [0, maxY / 2, maxY] }],
    labelForValue: number.format,
  })
  bars.setData({ datasets: [{ values }] })
  chart.setRenderBounds({ minX: 0, maxX: days.length, minY: 0, maxY })
}, { immediate: true })
</script>

<style scoped lang="scss">
.details {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
  font-variant-numeric: tabular-nums;

  b { font-size: 16px; color: #ffce8b; }
}

.discovery-chart {
  position: relative;
  height: 172px;
  margin-top: 10px;

  :deep(.x-labels), :deep(.y-labels) {
    color: var(--raccoon-text-muted);
    font-size: 11px;
  }

  :deep(.tick) { stroke: #e9b38d26; }
  :deep(.plot-area-border path) { stroke: #e9b38d44; }
  :deep(.bar) { fill: #b67a50; }
  :deep(.bar.highlighted) { fill: #ffce8b; }
  :deep(.hover-area) { fill: #e9b38d12; }
  :deep(.interactive-zone) { cursor: crosshair; }
}
</style>
