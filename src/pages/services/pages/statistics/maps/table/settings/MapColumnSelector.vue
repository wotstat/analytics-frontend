<template>
  <MapMetricOptions
    v-model:open="open"
    :selected
    :max-slots
    @select="toggle"
    @remove-metric="removeMetric"
    @clear="clear"
    @reset="reset" />
</template>

<script setup lang="ts">
import MapMetricOptions from '../../metrics/MapMetricOptions.vue'
import { sameMapSlot, type MapMetric, type MapMetricSlot } from '../../metrics/catalog/mapMetrics'

const props = defineProps<{ maxSlots: number, defaultColumns: readonly MapMetricSlot[] }>()
const selected = defineModel<MapMetricSlot[]>({ required: true })
const open = defineModel<boolean>('open', { default: false })
function toggle(value: MapMetricSlot) {
  const matches = (slot: MapMetricSlot) => sameMapSlot(slot, value)
  if (selected.value.some(matches)) {
    selected.value = selected.value.filter(slot => !matches(slot))
    return
  }
  if (selected.value.length < props.maxSlots) selected.value = [...selected.value, value]
}

function removeMetric(metric: MapMetric) {
  selected.value = selected.value.filter(slot => slot.metric !== metric)
}

function clear() {
  selected.value = []
}

function reset() {
  selected.value = [...props.defaultColumns]
}
</script>
