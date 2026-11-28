<template>
  <DebugSection id="sections-at"
    title="sectionsAt: сечения полигона и Area"
    description="Выбери фиксированную ось и двигай курсор по графику или меняй координату ползунком. Цветные отрезки показывают сечение, включая разрывы вокруг отверстия и между частями Area."
    source="src/shared/uiKit/chart/universalChart/plot/area/PolygonAreaInteractionSource.ts">

    <div class="debug-row">
      <label class="debug-control">
        <span class="debug-label">Фиксированная ось</span>
        <select v-model="axis">
          <option value="horizontal">X</option>
          <option value="vertical">Y</option>
        </select>
      </label>
      <label class="debug-control">
        <span class="debug-label">Координата</span>
        <input v-model.number="positions[axis]" type="range" min="0" max="100">
      </label>
      <span class="debug-value">{{ axis === 'horizontal' ? 'X' : 'Y' }} = {{ readout?.coordinate ?? '—' }}</span>
    </div>

    <DemoChartView :chart :height="270" />

    <div class="debug-row">
      <span>Отрезки по {{ axis === 'horizontal' ? 'Y' : 'X' }}</span>
      <span class="section-polygon">PolygonArea {{ readout?.polygon ?? '—' }}</span>
      <span class="section-area">AutoLineArea {{ readout?.area ?? '—' }}</span>
    </div>
  </DebugSection>
</template>

<script setup lang="ts">
import { markRaw, reactive, ref, shallowRef, watch } from 'vue'
import DebugSection from '@/pages/debug/shared/DebugSection.vue'
import { globalChartRenderManagerSteps4 } from '@/shared/ui/chart/VueChartRenderManager'
import { ChartClip } from '@/shared/uiKit/chart/universalChart/defs/ChartClip'
import { InteractionController } from '@/shared/uiKit/chart/universalChart/interaction/composable/InteractionController'
import { PolygonArea } from '@/shared/uiKit/chart/universalChart/plot/area/PolygonArea'
import { AutoLineArea } from '@/shared/uiKit/chart/universalChart/plot/line/autoLine/AutoLineArea'
import { UniversalChart } from '@/shared/uiKit/chart/universalChart/UniversalChart'
import { axisCoordinate, type Axis } from '@/shared/uiKit/chart/universalChart/utils/Axis'
import type { SectionRange } from '@/shared/uiKit/chart/universalChart/utils/axisSections'
import { PlotGroup } from '@/shared/uiKit/chart/universalChart/utils/PlotGroup'
import { buildChartScaffold } from '../shared/chartScaffold'
import DemoChartView from '../shared/DemoChartView.vue'

const axis = ref<Axis>('horizontal')
const positions = reactive({ horizontal: 25, vertical: 50 })
const readout = shallowRef<{ coordinate: string, polygon: string, area: string }>()

const polygon = new PolygonArea('section-polygon')
polygon.setPoints([
  rectangle(8, 15, 43, 85),
  rectangle(17, 37, 34, 63),
])
const area = new AutoLineArea({ classes: 'section-area', lines: true, smoothingMethod: 'monotone' })
const bands = [[50, 25, 71], [58, 38, 82], [66, 22, 64], null, [74, 36, 64], [84, 23, 80], [94, 33, 66]]
area.setPoints(
  bands.map(band => band && { x: band[0], y: band[2] }),
  bands.map(band => band && { x: band[0], y: band[1] }),
)

const chart = markRaw(new UniversalChart({
  layoutVariant: 'vertical',
  renderManager: globalChartRenderManagerSteps4,
  renderBounds: { minX: 0, maxX: 100, minY: 0, maxY: 100 },
}))
const controller = new InteractionController()
const plotRoot = new PlotGroup().addPlot(polygon).addPlot(area)
buildChartScaffold({ chart, plotRoot, controller, clip: new ChartClip('center') })

const guide = createPath('section-guide')
const polygonPath = createPath('section-polygon', 'section-segment')
const areaPath = createPath('section-area', 'section-segment')
const paths = [guide, polygonPath, areaPath]

controller.addComponent({
  attach: root => root.append(...paths),
  detach: () => paths.forEach(path => path.remove()),
  renderInteraction: ({ space, input }) => {
    const currentAxis = axis.value
    const fixed = positions[currentAxis]
    const pointerCoordinate = input.pointer?.point[axisCoordinate(currentAxis)]
    const { x, y, width, height } = space.layout
    const vertical = currentAxis === 'horizontal'
    const coordinate = pointerCoordinate ?? (vertical ? space.chartToLayoutX(fixed) : space.chartToLayoutY(fixed))

    const polygonRanges = polygon.interaction.sectionsAt(currentAxis, coordinate, space)
    const areaRanges = area.interaction.sectionsAt(currentAxis, coordinate)
    guide.setAttribute('d', sectionPath(currentAxis, coordinate, [vertical ? [y, y + height] : [x, x + width]]))
    polygonPath.setAttribute('d', sectionPath(currentAxis, coordinate, polygonRanges))
    areaPath.setAttribute('d', sectionPath(currentAxis, coordinate, areaRanges))

    const fromLayout = (value: number) => vertical ? space.layoutToChartY(value) : space.layoutToChartX(value)
    const fixedCoordinate = vertical ? space.layoutToChartX(coordinate) : space.layoutToChartY(coordinate)
    readout.value = {
      coordinate: fixedCoordinate.toFixed(1),
      polygon: formatRanges(polygonRanges, fromLayout),
      area: formatRanges(areaRanges, fromLayout),
    }
  },
})

watch([axis, () => positions[axis.value]], () => controller.scheduleRender())

function rectangle(left: number, bottom: number, right: number, top: number) {
  return [{ x: left, y: bottom }, { x: right, y: bottom }, { x: right, y: top }, { x: left, y: top }]
}

function createPath(...classes: string[]) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.classList.add(...classes)
  return path
}

function sectionPath(axis: Axis, coordinate: number, ranges: readonly SectionRange[]) {
  return ranges.map(([start, end]) => axis === 'horizontal'
    ? `M${coordinate},${start}L${coordinate},${end}`
    : `M${start},${coordinate}L${end},${coordinate}`).join(' ')
}

function formatRanges(ranges: readonly SectionRange[], fromLayout: (value: number) => number) {
  return ranges.map(([start, end]) => {
    const first = fromLayout(start)
    const last = fromLayout(end)
    return `[${Math.min(first, last).toFixed(1)}; ${Math.max(first, last).toFixed(1)}]`
  }).join(' · ') || '—'
}
</script>

<style scoped lang="scss">
.section-polygon,
:deep(.section-polygon) {
  color: #38b6ff;
}

.section-area,
:deep(.section-area) {
  color: #ffb02e;
}

:deep(.section-polygon path) {
  fill-rule: evenodd;
}

:deep(.section-polygon path),
:deep(.section-area .area) {
  fill: currentColor;
  fill-opacity: 0.2;
}

:deep(.section-polygon path),
:deep(.section-area .line) {
  stroke: currentColor;
}

:deep(.section-guide),
:deep(.section-segment) {
  fill: none;
  pointer-events: none;
}

:deep(.section-guide) {
  stroke: #ffffff80;
  stroke-dasharray: 3 3;
}

:deep(.section-segment) {
  stroke: currentColor;
  stroke-linecap: round;
  stroke-width: 4px;
}
</style>
