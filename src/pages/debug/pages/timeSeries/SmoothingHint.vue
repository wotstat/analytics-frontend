<template>
  <DebugSection
    id="smoothing-hint"
    title="Подсказка о сглаживании"
    description="Измените ряд или порог и сравните оценку с видом графика. Здесь сброс подсказки действует только в примере."
    source="src/shared/ui/chart/timeSeries/utils/timeSeriesNoise.ts">
    <div class="debug-row">
      <label class="debug-control">Ряд
        <select v-model="sample" class="debug-select">
          <option value="noise">Тренд с шумом</option>
          <option value="jumps">Чередующиеся скачки</option>
          <option value="wave">Плавная волна</option>
          <option value="outlier">Одиночный выброс</option>
          <option value="short">Короткий ряд</option>
        </select>
      </label>
      <label class="debug-control">Амплитуда {{ amplitude }}
        <input
          v-model.number="amplitude"
          type="range"
          min="0"
          max="80">
      </label>
      <label class="debug-control">Порог {{ threshold }}%
        <input
          v-model.number="threshold"
          type="range"
          min="1"
          max="100">
      </label>
      <label class="debug-control">
        <input v-model="gap" type="checkbox"> Разрыв в данных
      </label>
      <button
        type="button"
        class="debug-button"
        :disabled="!hintDismissed"
        @click="resetHint">Вернуть подсказку</button>
    </div>

    <p class="debug-hint">
      Оценка шумности <b class="noise-score">{{ scoreLabel }}</b>.
      Порог по умолчанию {{ defaultThreshold }}%.
      {{ hintStatus }}
    </p>

    <TimeSeriesPanel
      :chart
      :legend
      :has-values="true"
      :show-legend="false"
      :format-value="formatValue">
      <template #toolbar>
        <HistoryAverageOptions
          :key="hintVersion"
          v-model="averageWindow"
          :hint-key
          :show-hint
          @accept-hint="hintDismissed = true" />
      </template>
    </TimeSeriesPanel>
  </DebugSection>
</template>

<script setup lang="ts">
import { computed, markRaw, ref, watch } from 'vue'
import DebugSection from '@/pages/debug/shared/DebugSection.vue'
import HistoryAverageOptions from '@/pages/services/pages/statistics/shared/history/period/HistoryAverageOptions.vue'
import type { HistoryAverageWindow } from '@/pages/services/pages/statistics/shared/history/period/historyStep'
import TimeSeriesPanel from '@/shared/ui/chart/timeSeries/panel/TimeSeriesPanel.vue'
import { TimeSeriesChart } from '@/shared/ui/chart/timeSeries/chart/TimeSeriesChart'
import { useLegend } from '@/shared/ui/chart/legend/useLegend'
import { DAY, utcDayStart } from '@/shared/ui/chart/timeSeries/utils/timeSeriesTime'
import { movingAveragePoints } from '@/shared/ui/chart/timeSeries/utils/movingAverage'
import { smoothingNoiseThreshold, timeSeriesNoiseScore } from '@/shared/ui/chart/timeSeries/utils/timeSeriesNoise'
import { isAlwaysHidden } from '@/shared/uiKit/tipBubble/useTipBubble'
import { resetBubbleKeys } from '../tipBubble/shared/storage'

type Sample = 'noise' | 'jumps' | 'wave' | 'outlier' | 'short'

const start = utcDayStart('2026-01-01')
const defaultThreshold = Math.round(smoothingNoiseThreshold * 100)
const percent = new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 1 })
const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })
const sample = ref<Sample>('noise')
const amplitude = ref(45)
const threshold = ref(defaultThreshold)
const gap = ref(false)
const hintKey = 'debug-history-smoothing-hint'
const hintVersion = ref(0)
const hintDismissed = ref(isAlwaysHidden(hintKey))
const averageWindow = ref<HistoryAverageWindow>(null)

const legend = useLegend(() => [{ tag: 'sample', name: 'Значение', color: 'var(--blue-thin-color)' }])
const chart = markRaw(new TimeSeriesChart(legend.highlightSync))
chart.setTimeAxis('day')
const formatValue = (value: number) => number.format(value)
chart.setValueFormat({ formatValue, fractional: true })

function sampleValue(index: number, kind: Sample, amplitude: number) {
  const trend = 50 + index * 0.17
  if (kind === 'wave') return trend + Math.sin(index / 6) * amplitude / 3
  if (kind === 'outlier') return trend + (index === 37 ? amplitude : 0)
  if (kind === 'jumps' || kind === 'short') return trend + (index % 2 ? 1 : -1) * amplitude / 2

  const random = Math.sin(index * 12.9898 + 78.233) * 43758.5453
  return trend + (random - Math.floor(random) - 0.5) * amplitude
}

const points = computed(() => Array.from({ length: sample.value === 'short' ? 10 : 80 }, (_, index) => {
  if (gap.value && index >= 24 && index < 30) return null
  return { x: start + index * DAY, y: sampleValue(index, sample.value, amplitude.value) }
}))
const displayed = computed(() => {
  const window = averageWindow.value
  return window === null ? points.value : movingAveragePoints(points.value, window)
})
watch(displayed, values => chart.setSeries([{ tag: 'sample', points: values }]), { immediate: true })

const score = computed(() => timeSeriesNoiseScore(points.value))
const scoreLabel = computed(() => score.value === null ? 'недостаточно точек' : percent.format(score.value))
const showHint = computed(() => {
  if (averageWindow.value !== null) return false
  const noise = score.value
  return noise !== null && noise >= threshold.value / 100
})
const hintStatus = computed(() => {
  if (hintDismissed.value) return 'Подсказка отмечена как просмотренная.'
  if (showHint.value) return 'Лампочка показана.'
  return 'Лампочка скрыта.'
})

function resetHint() {
  resetBubbleKeys(hintKey)
  hintVersion.value++
  averageWindow.value = null
  hintDismissed.value = false
}
</script>
