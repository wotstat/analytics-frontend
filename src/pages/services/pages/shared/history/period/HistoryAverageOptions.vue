<template>
  <ToolbarGroup class="average-options toolbar-options">
    <TipBubbleText
      ref="hint"
      :bubble-key="hintKey"
      :page-padding="12"
      :display="averageWindow === null && showHint"
      text="График шумный. Чтобы сделать его плавнее, примените сглаживание." />
    <ToolbarOptions
      class="options"
      :model-value="averageWindow"
      :options="averageOptions"
      clearable
      @update:model-value="select" />
  </ToolbarGroup>
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue'
import ToolbarGroup from '@/shared/ui/chart/timeSeries/toolbar/layout/ToolbarGroup.vue'
import ToolbarOptions from '@/shared/ui/chart/timeSeries/toolbar/options/ToolbarOptions.vue'
import type { ToolbarOption } from '@/shared/ui/chart/timeSeries/toolbar/options/toolbarOptions'
import TipBubbleText from '@/shared/ui/tipBubble/TipBubbleText.vue'
import type { HistoryAverageWindow } from './historyStep'

const props = withDefaults(defineProps<{ showHint?: boolean, hintKey?: string }>(), {
  hintKey: 'history-smoothing-hint',
})
const averageWindow = defineModel<HistoryAverageWindow>({ required: true })
const emit = defineEmits<{ acceptHint: [] }>()
const hint = useTemplateRef('hint')

const averageOptions = ([3, 5, 7] as const).map(window => ({
  value: window,
  label: `avg${window}`,
  tooltip: `Скользящее среднее по ${window} соседним точкам. Повторное нажатие выключает сглаживание`,
})) satisfies readonly ToolbarOption<NonNullable<HistoryAverageWindow>>[]

function select(window: HistoryAverageWindow) {
  if (window !== null && averageWindow.value === null && props.showHint) {
    hint.value?.accept()
    emit('acceptHint')
  }
  averageWindow.value = window
}
</script>

<style scoped lang="scss">
.average-options {
  .options {
    display: contents;
  }

  :deep(.tip-bubble) {
    flex: none;
  }
}
</style>
