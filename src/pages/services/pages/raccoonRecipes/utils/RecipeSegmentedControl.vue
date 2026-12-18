<template>
  <OptionButtons
    v-model="model"
    :options
    class="recipe-segments"
    :class="{ compact }"
    v-slot="{ option }">
    <slot :option>{{ option }}</slot>
  </OptionButtons>
</template>

<script setup lang="ts" generic="Option extends string">
import OptionButtons from '@/shared/uiKit/selection/OptionButtons.vue'

defineProps<{ options: readonly Option[], compact?: boolean }>()
const model = defineModel<Option>({ required: true })
</script>

<style scoped lang="scss">
.recipe-segments {
  --option-buttons-gap: 2px;
  --option-button-height: 26px;
  --option-button-padding: 0 8px;
  --option-button-font-size: 13px;

  padding: 2px;
  border-radius: 7px;
  background: #1b1411a6;
  border: 1px solid #8254387a;

  &.compact {
    --option-buttons-wrap: nowrap;
    --option-button-height: 24px;
    --option-button-padding: 0 7px;
    --option-button-font-size: 12px;
  }

  :deep(button.option) {
    background: transparent;
    color: var(--raccoon-text-muted);
  }

  @media (hover: hover) and (pointer: fine) {
    :deep(button.option:not(.active, :disabled):hover) {
      background: #e9b38d1a;
      color: var(--raccoon-text);
    }
  }

  :deep(button.option.active) {
    background: var(--raccoon-accent);
    color: var(--raccoon-text);
  }
}
</style>
