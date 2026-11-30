<template>
  <div>
    <BadgesLine
      ref="badges"
      v-model="selectedVehicles"
      :tag-to-text="tag => getTankName(tag, true)"
      show-add-button
      @open-select-modal="displayPopup = !displayPopup" />
    <VehicleSelector
      v-model="selectedVehicles"
      v-model:display-popup="displayPopup"
      :target-element="badges?.$el ?? null"
      :close-on-outside-window="closeOnOutsideWindow"
      :game
      :regions
      :vehicles />
  </div>
</template>

<script setup lang="ts">
import { ref, useTemplateRef, type ComponentInstance } from 'vue'
import { getTankName } from '@/shared/i18n/i18n'
import BadgesLine from '../components/badges/BadgesLine.vue'
import VehicleSelector from './VehicleSelector.vue'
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
const displayPopup = ref(false)
const badges = useTemplateRef<ComponentInstance<typeof BadgesLine<string>>>('badges')

</script>
