<template>
  <section class="threshold-filter panel-section" :class="{ 'modal-mode': isModal }">
    <h3 class="label">{{ label }}</h3>
    <div class="thresholds mt-font">
      <button
        v-for="threshold in thresholds"
        :key="threshold"
        type="button"
        class="option"
        :class="{ active: selected === threshold }"
        @click="selected = threshold">{{ threshold }}</button>
    </div>
  </section>
</template>

<script setup lang="ts" generic="Threshold extends number">
defineProps<{ label: string, thresholds: readonly Threshold[], isModal: boolean }>()
const selected = defineModel<Threshold>({ required: true })
</script>

<style scoped lang="scss">
.thresholds {
  display: flex;
  gap: 4px;

  .option {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    min-width: 0;
    height: 26px;
    padding: 0 3px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.08);
    font-size: 14px;

    @media (hover: hover) and (pointer: fine) {
      &:hover {
        background: rgba(255, 255, 255, 0.18);
      }
    }

    &.active {
      background: var(--blue-color);
    }
  }
}

.threshold-filter.modal-mode {
  .label {
    font-size: 16px;
  }

  .thresholds {
    gap: 6px;

    .option {
      height: 28px;
      font-size: 16px;
    }
  }
}
</style>
