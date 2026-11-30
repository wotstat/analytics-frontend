<template>
  <PanelPopover v-model="displayPopup" :target="targetElement" :width="350" scroll-mode="child"
    :placement="['bottom-start', 'top-start', 'bottom-float', 'top-float']">
    <VehiclePopup v-model="selectedVehicles" :vehicles />
  </PanelPopover>
</template>

<script setup lang="ts">

import VehiclePopup from './VehiclePopup.vue'
import PanelPopover from '@/shared/ui/popover/PanelPopover.vue'
import type { VehicleListMode } from '@/shared/game/domain/vehicles/types'

defineProps<{
  targetElement: HTMLElement | null
  singleSelect: boolean
  vehicles?: VehicleListMode
}>()

const selectedVehicles = defineModel<Set<string>>({ required: true })
const displayPopup = defineModel<boolean>('displayPopup', { required: true })

</script>
