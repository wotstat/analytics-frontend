<template>
  <CompareMetaLayout
    class="vehicle-comparison"
    v-bind="props"
    brand="ТЕХНИКА"
    :show-rivals>
    <template v-if="$slots.background" #background><slot name="background" /></template>
    <template v-if="$slots.selection" #selection><slot name="selection" /></template>
    <template v-if="$slots['value-icon']" #value-icon><slot name="value-icon" /></template>
    <template #image="{ source }">
      <VehicleImage v-if="source.tankTag"
        class="vehicle-image"
        :tag="source.tankTag"
        size="shop"
        :game="regionToGame(source.region)"
        loading="eager" />
    </template>
    <slot />
  </CompareMetaLayout>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue'
import type { MetaFormat } from '@/meta/utils'
import VehicleImage from '@/shared/game/components/vehicles/vehicleImage/VehicleImage.vue'
import { regionToGame } from '@/shared/game/domain/wot'
import CompareMetaLayout from '../../../shared/meta/CompareMetaLayout.vue'
import type { CompareMetaSource } from '../../../shared/meta/utils/types'

type VehicleSource = CompareMetaSource & { tankTag?: string, region: string }
const props = defineProps<{
  format: MetaFormat
  region: string
  heading: string
  subtitle?: string
  details?: string
  sources: VehicleSource[]
  hasValues: boolean
  stateMessage?: string
  background?: Component
}>()
const showRivals = computed(() => props.sources.length >= 1 && props.sources.length <= 2 && props.sources.every(source => source.tankTag))
</script>

<style scoped lang="scss">
.vehicle-comparison.duel {
  :deep(.rival .vehicle-image) {
    position: absolute;
    width: 370px;
    max-width: none;
    top: -68px;
    left: 140px;
    transform: scaleX(-1);
    filter: drop-shadow(0 12px 22px #0009);
    z-index: 1;
  }

  :deep(.rival:nth-child(2) .vehicle-image) {
    left: auto;
    right: 140px;
    transform: none;
  }

  &.single-source :deep(.rival .vehicle-image) {
    width: 620px;
    top: auto;
    bottom: -30px;
    left: auto;
    right: -130px;
    transform: none;
  }

  &.format-twitter {
    &:not(.single-source) :deep(.rival .vehicle-image) {
      width: 380px;
      top: -70px;
    }

    &.single-source :deep(.rival .vehicle-image) {
      width: 580px;
      bottom: -28px;
      right: -120px;
    }
  }
}
</style>
