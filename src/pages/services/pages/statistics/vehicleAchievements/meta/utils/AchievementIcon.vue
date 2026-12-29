<template>
  <Icon :icon="availableSlots[metric].icon" :viewBox />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Icon from '@/shared/game/components/efficiencyIcon/IconRenderer.vue'
import { availableSlots, type Slot } from '../../../vehicles/metrics/catalog/vehicleMetrics'

const props = defineProps<{ metric: Slot }>()
const viewBox = computed(() => {
  if (props.metric === 'marks_p100') return '3 8.9 26 14.2'
  return props.metric.startsWith('marks_') ? '6 8.95 20 14.1' : '5 7 22 18'
})
</script>
