<template>
  <span class="mastered-badge">
    <Checkmark /> Освоенный рецепт
  </span>
</template>

<script setup lang="ts">
import Checkmark from '@/shared/uiKit/contextMenu/assets/checkmark.bold.svg'
</script>

<style scoped lang="scss">
.mastered-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 5px;
  background: #b7e7aa14;
  color: var(--raccoon-mastered);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;

  svg {
    width: 11px;
    height: 11px;
    fill: currentColor;
  }
}
</style>
