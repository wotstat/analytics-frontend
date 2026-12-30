<template>
  <div class="text-tooltip">
    <div v-if="title" class="title">{{ title }}</div>
    <div :class="{ caption: title }">{{ text }}</div>
  </div>
</template>

<script setup lang="ts">
import type { TextTooltipProps } from '../types'

defineProps<TextTooltipProps>()
</script>

<style scoped lang="scss">
.text-tooltip {
  max-width: 320px;
  padding: 6px 8px;
  line-height: 1.2;
  white-space: pre-wrap;
  font-size: 14px;

  .title,
  .caption {
    max-width: 85vw;
    overflow-wrap: anywhere;
  }

  .title {
    font-weight: 600;
  }

  .caption {
    margin-top: 3px;
    font-size: 13px;
    opacity: 0.75;
  }
}
</style>
