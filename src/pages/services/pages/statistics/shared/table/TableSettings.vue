<template>
  <ToolbarButton
    ref="trigger"
    :icon="SettingsIcon"
    variant="surface"
    size="large"
    @click="toggle" />

  <ResponsivePanelPopover
    v-model="open"
    :target="target"
    title="Настройки таблицы"
    :width="250"
    density="compact"
    :placement="['bottom-end', 'bottom-float', 'top-end']">
    <template #content="{ isModal }">
      <div class="table-settings" :class="{ 'modal-mode': isModal }">
        <div v-if="period !== undefined" class="options panel-section">
          <h3>Показывать значения</h3>
          <label v-for="option in tableStatisticsPeriods" :key="option.value" class="option">
            <input
              v-model="period"
              type="radio"
              :name="periodGroup"
              :value="option.value">
            {{ option.label }}
          </label>
        </div>
        <div v-if="!hideAppearance" class="options panel-section">
          <h3>Оформление</h3>
          <label class="option">
            <input v-model="showValueBars" type="checkbox">
            Индикаторы значений
          </label>
          <label v-if="showValueBars" class="option palette-option">
            <input v-model="extendedPalette" type="checkbox">
            Расширенная палитра
          </label>
          <slot name="appearance" />
        </div>
        <div class="options panel-section">
          <h3>Сортировка</h3>
          <label class="option">
            <input v-model="pinCompared" type="checkbox">
            Закреплять строки из сравнения
          </label>
        </div>
        <div v-if="showAdvanced" class="options panel-section">
          <h3>История данных</h3>
          <label class="option">
            <input v-model="fromBeginning" type="checkbox">
            Начинать с самого начала
          </label>
        </div>
      </div>
    </template>
  </ResponsivePanelPopover>
</template>

<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from 'vue'
import SettingsIcon from '@/assets/icons/settings.svg'
import ResponsivePanelPopover from '@/shared/ui/popover/ResponsivePanelPopover.vue'
import ToolbarButton from '@/shared/ui/toolbarButton/ToolbarButton.vue'
import { tableStatisticsPeriods, type TableStatisticsPeriod } from './statisticsPeriods'
import { useTablePreferences } from './useTablePreferences'

defineProps<{ hideAppearance?: boolean }>()
const period = defineModel<TableStatisticsPeriod>()
const periodGroup = `table-period-${useId()}`
const { showValueBars, extendedPalette, pinCompared } = useTablePreferences()
const fromBeginning = defineModel<boolean | undefined>('fromBeginning', { default: undefined })
const open = ref(false)
const showAdvanced = ref(false)
const trigger = useTemplateRef<InstanceType<typeof ToolbarButton>>('trigger')
const target = computed(() => trigger.value?.element ?? null)

function toggle(event: MouseEvent) {
  if (!open.value) showAdvanced.value = fromBeginning.value !== undefined && event.altKey
  open.value = !open.value
}
</script>

<style scoped lang="scss">
.options {
  :deep(.option + .option) {
    margin-top: 3px;
  }

  .palette-option {
    margin-top: 6px;
  }

  :deep(.option) {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: inherit;
    cursor: pointer;
    -webkit-user-select: none;
    user-select: none;

    input {
      margin: 0;
      accent-color: var(--blue-thin-color);
    }
  }
}

.table-settings.modal-mode {
  font-size: 16px;

  .options {
    h3 {
      font-size: 16px;
    }

    :deep(.option) {
      min-height: 25px;
      padding-block: 4px;
      box-sizing: border-box;
      gap: 10px;

      input {
        flex: none;
        width: 18px;
        height: 18px;
      }
    }
  }
}
</style>
