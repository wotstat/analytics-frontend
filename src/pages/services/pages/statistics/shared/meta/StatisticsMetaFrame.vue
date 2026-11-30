<template>
  <MetaCard
    header-divider
    class="statistics-meta-frame"
    :specific-brand="brand"
    :label
    :background>
    <template v-if="$slots.background" #background>
      <slot name="background" />
    </template>
    <template #content><slot /></template>
    <template #footer />
  </MetaCard>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import MetaCard from '@/shared/ui/meta/components/MetaCard.vue'

defineProps<{ brand: string, label: string, background?: Component }>()
</script>

<style scoped lang="scss">
.statistics-meta-frame {
  --meta-card-padding: 32px 48px 0;
  gap: 24px;

  :deep(.heading) {
    padding-bottom: 19px;
  }

  :deep(.content-body) {
    justify-content: flex-start;
  }
}
</style>
