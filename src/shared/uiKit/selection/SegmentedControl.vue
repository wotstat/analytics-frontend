<template>
  <OptionButtons
    v-model="model"
    :options
    class="segmented-control"
    v-slot="{ option }">
    <slot :option>{{ option }}</slot>
  </OptionButtons>
</template>

<script setup lang="ts" generic="Option extends string | number">
import OptionButtons from './OptionButtons.vue'

defineProps<{ options: readonly Option[] }>()
const model = defineModel<Option>({ required: true })
</script>

<style scoped lang="scss">
.option-buttons.segmented-control {
  --option-buttons-gap: 0px;
  --option-button-height: calc(var(--segmented-control-height, 30px) - 4px);
  --option-button-radius: 3px;

  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  box-sizing: border-box;
  padding: 2px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.05);

  :deep(button.option) {
    background: transparent;
    color: rgba(255, 255, 255, 0.65);
    transition: color 0.15s;
  }

  :deep(button.option.active) {
    background: rgba(255, 255, 255, 0.14);
    color: white;
  }

  @media (hover: hover) and (pointer: fine) {
    :deep(button.option:not(.active, :disabled):hover) {
      background: transparent;
      color: white;
    }
  }
}
</style>
