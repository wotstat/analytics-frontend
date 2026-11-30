<template>
  <ResponsivePanelPopover
    v-model="displayPopup"
    :target="targetElement"
    :close-on-outside-window="closeOnOutsideWindow"
    :width="350"
    title="Выбор техники"
    scroll-mode="child"
    modal-full-height
    :placement="['bottom-start', 'top-start', 'bottom-float', 'top-float']">
    <template #controls>
      <ToolbarButton
        :icon="Reload"
        class="reset"
        variant="round"
        :disabled="!popup?.canReset"
        @click="popup?.reset()" />
    </template>

    <template #header-content>
      <div ref="headerTarget" class="vehicle-selector-header-content"></div>
    </template>

    <template #content="{ isModal }">
      <VehiclePopup
        ref="popup"
        v-model="selectedVehicles"
        :game
        :regions
        :vehicles
        :tank-list="tankList"
        :header-target="headerTarget"
        :is-modal="isModal" />
    </template>
  </ResponsivePanelPopover>
</template>

<script setup lang="ts">

import { useTemplateRef } from 'vue'
import VehiclePopup from './VehiclePopup.vue'
import Reload from '@/assets/icons/reset.svg'
import ResponsivePanelPopover from '@/shared/ui/popover/ResponsivePanelPopover.vue'
import ToolbarButton from '@/shared/ui/toolbarButton/ToolbarButton.vue'
import type { QueryRegion } from '@/shared/game/domain/region/regions'
import type { VehicleListMode } from '@/shared/game/domain/vehicles/types'
import type { GameVendor } from '@/shared/game/domain/wot'
import type { CloseOnOutsideWindow } from '@/shared/uiKit/popover/utils'

defineProps<{
  targetElement: HTMLElement | null
  singleSelect?: boolean
  closeOnOutsideWindow?: CloseOnOutsideWindow
  game?: GameVendor
  regions?: readonly QueryRegion[]
  vehicles?: VehicleListMode
  tankList?: InstanceType<typeof VehiclePopup>['$props']['tankList']
}>()

const selectedVehicles = defineModel<Set<string>>({ required: true })
const displayPopup = defineModel<boolean>('displayPopup', { required: true })
const popup = useTemplateRef<InstanceType<typeof VehiclePopup>>('popup')
const headerTarget = useTemplateRef<HTMLElement>('headerTarget')

</script>

<style scoped lang="scss">
:global(.panel-header:has(.vehicle-selector-header-content)) {
  --panel-header-padding: var(--panel-padding) var(--panel-padding) 0;
}

:global(.responsive-panel-popup .modal .popup-header-content:has(> .vehicle-selector-header-content)) {
  padding-bottom: 0;
}

.reset {
  transition: background-color 0.2s, opacity 0.2s;

  &:disabled {
    opacity: 0;
    pointer-events: none;
  }
}
</style>
