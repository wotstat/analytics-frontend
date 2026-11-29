<template>
  <ToolbarButton
    ref="trigger"
    class="filter-trigger"
    variant="surface"
    size="large"
    :active="activeCount > 0"
    @click="open = !open">
    <FilterIcon class="filter-icon" />
    <span v-if="activeCount" class="active-count">{{ activeCount }}</span>
  </ToolbarButton>

  <ResponsivePanelPopover
    v-model="open"
    :target="target"
    title="Фильтр таблицы"
    :width="360"
    :placement="['bottom-start', 'bottom-float', 'top-start']">
    <template #controls>
      <ToolbarButton
        class="reset-button"
        :icon="Reload"
        variant="round"
        :disabled="!activeCount"
        @click="emit('reset')" />
    </template>

    <template #content="{ isModal }">
      <slot :is-modal="isModal" />
    </template>
  </ResponsivePanelPopover>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import Reload from '@/assets/icons/reset.svg'
import ResponsivePanelPopover from '@/shared/ui/popover/ResponsivePanelPopover.vue'
import ToolbarButton from '@/shared/ui/toolbarButton/ToolbarButton.vue'
import FilterIcon from './filter.svg'

defineProps<{ activeCount: number }>()
const emit = defineEmits<{ reset: [] }>()
const open = ref(false)
const trigger = useTemplateRef<InstanceType<typeof ToolbarButton>>('trigger')
const target = computed(() => trigger.value?.element ?? null)
</script>

<style scoped lang="scss">
.reset-button:disabled {
  visibility: hidden;
}

.filter-trigger {
  position: relative;

  .filter-icon {
    width: 14px;
    height: 14px;
  }

  .active-count {
    position: absolute;
    top: -4px;
    right: -4px;
    min-width: 14px;
    height: 14px;
    padding: 0 2px;
    border-radius: 10px;
    background: var(--blue-color);
    color: white;
    font-size: 10px;
    line-height: 14px;
  }
}
</style>
