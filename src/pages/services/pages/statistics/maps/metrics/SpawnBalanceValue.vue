<template>
  <span class="balance-value">
    <span>{{ first }}</span>
    <span class="versus">VS</span>
    <span>{{ second }}</span>
  </span>
</template>

<script setup lang="ts">
defineProps<{ first: string, second: string }>()
</script>

<style scoped lang="scss">
.balance-value {
  display: inline-flex;
  align-items: baseline;
  gap: 0.28em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;

  .versus {
    color: rgba(255, 255, 255, 0.45);
    font-size: 0.72em;
    font-weight: 600;
  }
}
</style>
