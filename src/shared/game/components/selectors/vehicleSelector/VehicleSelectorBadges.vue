<template>
  <BadgesLinePopover
    :tagToText="t => getTankName(t, true)"
    v-model="selectedVehicles"
    :close-on-outside-window="closeOnOutsideWindow"
    :width="350"
    scroll-mode="child"
    :placement="['bottom-start', 'top-start', 'bottom-float', 'top-float']">
    <VehiclePopup v-model="selectedVehicles" :game :regions :vehicles />
  </BadgesLinePopover>
</template>

<script setup lang="ts">
import { getTankName } from '@/shared/i18n/i18n'
import BadgesLinePopover from '../components/badges/BadgesLinePopover.vue'
import VehiclePopup from './VehiclePopup.vue'
import type { QueryRegion } from '@/shared/game/domain/region/regions'
import type { VehicleListMode } from '@/shared/game/domain/vehicles/types'
import type { GameVendor } from '@/shared/game/domain/wot'
import { CloseOnOutsideWindow } from '@/shared/uiKit/popover/utils'

defineProps<{
  closeOnOutsideWindow?: CloseOnOutsideWindow
  game?: GameVendor
  regions?: readonly QueryRegion[]
  vehicles?: VehicleListMode
}>()

const selectedVehicles = defineModel<Set<string>>({ default: () => new Set() })

</script>
