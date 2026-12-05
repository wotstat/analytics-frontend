<template>
  <div class="resource-tooltip">
    <span class="label">{{ label }}</span>
    <span v-if="description" class="description">{{ description }}</span>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  label: string
  description?: string
}>()
</script>

<style scoped lang="scss">
.resource-tooltip {
  max-inline-size: min(320px, calc(100vw - 24px));
  padding: 6px 8px;
  font-size: 14px;
  line-height: 1.25;
  overflow-wrap: anywhere;

  &:has(.description) .label {
    font-weight: 600;
  }

  .description {
    display: block;
    margin-block-start: 3px;
    color: #bcb6b1;
    font-size: 13px;
  }
}
</style>
