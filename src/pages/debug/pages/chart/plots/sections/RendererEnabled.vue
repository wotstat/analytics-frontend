<template>
  <DebugSection id="renderer-enabled"
    title="Включение рендереров"
    description="Выключи оранжевую линию или всю группу и посмотри, как меняется верхняя граница оси Y."
    source="src/pages/debug/pages/chart/plots/sections/RendererEnabled.vue">

    <div class="debug-row">
      <label class="debug-control">
        <input v-model="showLine" type="checkbox">
        Оранжевая линия
      </label>
      <label class="debug-control">
        <input v-model="showGroup" type="checkbox">
        Группа оранжевой и зелёной линий
      </label>
      <span class="debug-hint">Максимум Y <span class="debug-value">{{ maxY ?? '—' }}</span></span>
    </div>

    <ChartStage :chart />

    <p class="debug-note">
      Сними галочку у оранжевой линии, затем выключи и снова включи группу. Зелёная линия вернётся,
      а оранжевая останется скрытой. Для переключения достаточно присвоить
      <span class="debug-value">line.isEnabled = showLine</span> или <span class="debug-value">group.isEnabled = showGroup</span>.
    </p>
  </DebugSection>
</template>

<script setup lang="ts">
import { markRaw, ref, watch } from 'vue'
import DebugSection from '@/pages/debug/shared/DebugSection.vue'
import { globalChartRenderManagerSteps4 } from '@/shared/ui/chart/VueChartRenderManager'
import { UniversalChart } from '@/shared/uiKit/chart/universalChart/UniversalChart'
import { AutoLine } from '@/shared/uiKit/chart/universalChart/plot/line/autoLine/AutoLine'
import { PlotGroup } from '@/shared/uiKit/chart/universalChart/utils/PlotGroup'
import ChartStage from '../shared/ChartStage.vue'

const showLine = ref(true)
const showGroup = ref(true)
const maxY = ref<number>()

const baseline = new AutoLine({ classes: 'series-a' })
  .setPoints([12, 22, 15, 30, 25].map((y, x) => ({ x, y })))
const line = new AutoLine({ classes: 'series-b' })
  .setPoints([68, 90, 72, 82, 77].map((y, x) => ({ x, y })))
const guide = new AutoLine({ classes: 'series-c' })
  .setPoints([41, 55, 44, 60, 51].map((y, x) => ({ x, y })))
const group = new PlotGroup().addPlot(guide).addPlot(line)

const chart = markRaw(new UniversalChart({ renderManager: globalChartRenderManagerSteps4, minLayoutSize: 16 })
  .addPlot(baseline, 'plot')
  .addPlot(group, 'plot'))

chart.onAfterRender.on(({ space }) => maxY.value = space.bounds.maxY)

watch(showLine, enabled => line.isEnabled = enabled)
watch(showGroup, enabled => group.isEnabled = enabled)
</script>
