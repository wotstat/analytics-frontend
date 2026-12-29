<template>
  <div class="labels">
    <div v-for="(label, index) in labels"
      :key="index"
      class="label"
      :style="{ top: (positions[index] ?? 0) + 'px', color: label.color }">
      <span v-if="label.name" v-fit-text class="mt-font">{{ label.name }}</span>
      <AchievementIcon v-else :metric="label.slot" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onScopeDispose, shallowRef } from 'vue'
import type { UniversalChart } from '@/shared/uiKit/chart/universalChart/UniversalChart'
import AchievementIcon from '../../utils/AchievementIcon.vue'
import { vFitText } from '../../utils/fitText'
import type { AchievementChartLabel } from './AchievementChart'

const props = defineProps<{ chart: UniversalChart, labels: AchievementChartLabel[] }>()
const positions = shallowRef<number[]>([])

// Сохраняем порядок линий и оставляем место для соседних подписей у края графика.
const gap = 44
const unsubscribe = props.chart.onAfterRender.on(({ space }) => {
  const sorted = props.labels
    .map(({ value }, index) => ({ index, y: space.chartToLayoutY(value) }))
    .sort((a, b) => a.y - b.y)

  const result: number[] = []
  let top = gap / 2
  for (const [i, label] of sorted.entries()) {
    const bottom = space.layout.height - gap / 2 - gap * (sorted.length - i - 1)
    result[label.index] = Math.min(bottom, Math.max(top, label.y))
    top = result[label.index] + gap
  }

  positions.value = result
})
onScopeDispose(unsubscribe)
</script>

<style scoped lang="scss">
.labels {
  display: grid;
  flex: none;
  grid-template-rows: 100%;
  justify-items: start;
  align-items: start;

  .label {
    grid-area: 1 / 1;
    position: relative;
    transform: translateY(-50%);
  }

  span {
    display: block;
    max-width: 268px;
    white-space: nowrap;
    font-size: 42px;
    font-weight: 800;
    line-height: 1;
  }

  svg {
    display: block;
    width: 60px;
    height: 39px;
  }
}

.mastery .labels svg {
  width: 51px;
  height: 40px;
}
</style>
