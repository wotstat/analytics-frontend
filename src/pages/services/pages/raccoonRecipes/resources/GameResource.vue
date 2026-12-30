<template>
  <span
    class="resource mt-font"
    :class="{
      'center-quantity': resource.isCurrency || centerQuantity,
      'has-name-tooltip': showNameTooltip,
    }"
    v-tooltip:recipeCardResource="tooltip">
    <span v-if="resource.icon || resource.vehicleName"
      class="picture"
      :class="{ layered: resource.overlay, centered: centerPicture }">
      <img v-if="resource.isEquipmentFilter"
        :src="resource.icon"
        :alt="resource.label"
        class="equipment-filter-icon">
      <span v-else
        class="artwork"
        :class="{ 'has-glow': resource.overlay?.glowColor }"
        :style="{ '--equipment-glow-color': resource.overlay?.glowColor }">
        <VehicleImage v-if="resource.vehicleName"
          :tag
          :size="vehicleImageSize"
          :alt="resource.label"
          class="icon vehicle" :class="vehicleImageSize" />
        <img v-else
          :src="resource.icon"
          :alt="resource.label"
          :class="[tag, props.kind, { 'any-container': resource.isAnyContainer }]"
          class="icon">
        <img v-if="resource.overlay"
          :src="resource.overlay.icon"
          :class="[resource.overlay.kind, resource.overlayId]"
          alt=""
          class="overlay">
      </span>
    </span>
    <span v-else class="unknown" :class="{ named: fallbackLabel }">
      {{ fallbackLabel || '?' }}
    </span>
    <span v-if="quantity" class="quantity">{{ quantity }}</span>
    <span v-if="vehicleCaption" class="vehicle-name">{{ vehicleCaption }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import VehicleImage from '@/shared/game/components/vehicles/vehicleImage/VehicleImage.vue'
import { formatResourceAmount, getResource } from './resourceCatalog'
import { resourceTooltip } from './utils/resourceTooltip'

const props = defineProps<{
  tag: string
  amount?: string | number
  quantityLabel?: string
  centerQuantity?: boolean
  centerPicture?: boolean
  showNameTooltip?: boolean
  hideVehicleName?: boolean
  vehicleImageSize?: 'preview' | 'shop'
  kind?: string
  variant?: string
  fallbackLabel?: string
}>()

const resource = computed(() => getResource(props.tag, props.kind, props.variant))
const vehicleCaption = computed(() => props.hideVehicleName ? undefined : resource.value.vehicleName)
const quantity = computed(() => props.quantityLabel ?? formatResourceAmount(props.amount, resource.value))
const tooltip = computed(() => resourceTooltip({
  label: resource.value.label || props.fallbackLabel || 'Ресурс не распознан',
  description: resource.value.description,
  disabled: !props.showNameTooltip,
}))
</script>

<style scoped lang="scss">
@use '../utils/theme';

.resource {
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  justify-items: center;
  width: 100%;
  height: 100%;

  &.has-name-tooltip {
    cursor: help;
  }

  .picture,
  .unknown,
  .quantity,
  .vehicle-name {
    grid-area: 1 / 1;
  }

  .picture {
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    place-items: center;
    width: 100%;
    height: 100%;

    &:not(.centered):has(+ .quantity, ~ .vehicle-name) {
      translate: 0 var(--resource-picture-offset, -3px);
    }

    .artwork {
      display: block;
      width: 100%;
      height: 100%;
    }

    &.layered {
      .artwork {
        position: relative;
        width: auto;
        height: auto;
        max-width: 100%;
        max-height: 100%;
        aspect-ratio: 4 / 3;
        overflow: clip;

        .icon {
          // Фиксированная ширина иконки резервирует пропорции до загрузки.
          width: 360px;
          max-width: 100%;
        }

        &.has-glow {
          overflow: visible;

          .icon {
            filter: drop-shadow(0 0 8px var(--equipment-glow-color));
          }
        }
      }
    }
  }

  .icon,
  .overlay,
  .equipment-filter-icon {
    pointer-events: none;
    user-select: none;
  }

  .equipment-filter-icon {
    display: block;
    width: 100%;
    height: 100%;
    max-width: 90px;
    max-height: 90px;
    object-fit: contain;
  }

  .icon {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;

    &.item {
      scale: 0.9;
    }

    &.equipCoin {
      scale: 0.9;
    }

    &.gold,
    &.credits,
    &.nyLootboxFragment {
      scale: 1.15;
    }

    &.recertificationForm {
      scale: 0.9;
    }

    &.demountKit {
      scale: 0.9;
    }

    &.booster_xp {
      scale: 0.95;
    }

    &.personalBook {
      scale: 0.9;
    }

    &.enhancedAimDrivesBattleBooster {
      transform: scale(0.8) translateY(10%);
    }

    &.aimingStabilizerBattleBooster {
      scale: 0.75;
    }

    &.deluxEnhancedAimDrives {
      transform: scale(0.8) translateY(10%);
    }

    &.camouflageBattleBooster {
      scale: 0.8;
    }

    &.lootbox {
      scale: 0.9;

      &.any-container {
        scale: 0.75;
      }
    }

    &.customization {
      scale: 1.5;
    }

    &.ny27_celeb_g_2,
    &.ny27_celeb_b_2 {
      transform: scale(1.2) translateY(-2%);
    }

    &.vehicle.shop {
      transform: scale(1.2) translateX(-8%);
    }

    &.comboXpDirectivesBattleBooster1,
    &.xpDirectivesBattleBooster1,
    &.comboXpDirectivesBattleBooster2,
    &.xpDirectivesBattleBooster2 {
      transform: scale(1) translateY(-5%);
    }
  }

  .overlay {
    position: absolute;

    &.equipment {
      width: 32%;
      inset-block-start: 1%;
      inset-inline-start: 4%;

      &.deluxe {
        scale: 0.82;
      }
    }

    &.directive {
      width: 25%;
      bottom: 0;
      left: 10%;
    }
  }

  .unknown {
    align-self: center;
    color: theme.$placeholder;
    font-size: 20px;

    &.named {
      display: -webkit-box;
      max-width: 100%;
      max-height: 100%;
      box-sizing: border-box;
      padding: 2px 4px;
      overflow: hidden;
      font-size: 11px;
      line-height: 1.15;
      text-align: center;
      overflow-wrap: anywhere;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 4;
    }
  }

  .quantity,
  .vehicle-name {
    z-index: 1;
    align-self: end;
    max-width: 100%;
    margin-bottom: var(--resource-quantity-margin-bottom, -5px);
    color: var(--raccoon-text);
    font-size: var(--resource-quantity-font-size, 14px);
    line-height: 1.2;
    text-shadow: 0 1px 5px theme.$text-shadow;
    overflow-wrap: anywhere;
  }

  .quantity {
    justify-self: end;
    font-variant-numeric: tabular-nums;

    &:has(+ .vehicle-name) {
      align-self: start;
      margin-bottom: 0;
    }
  }

  .unknown.named+.quantity {
    grid-row: 2;
    margin-bottom: 0;
  }

  .vehicle-name {
    display: -webkit-box;
    overflow: hidden;
    text-align: center;
    text-wrap: balance;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  &.center-quantity .quantity {
    justify-self: center;
  }

  &:not(.center-quantity) .picture.centered + .quantity {
    transform: translate(-0.3em, -0.25em);
  }

  &:has(.equipment-filter-icon) {
    grid-template-rows: minmax(0, 1fr) auto;

    .picture {
      translate: none;
    }

    .quantity {
      grid-row: 2;
      margin-bottom: var(--resource-quantity-margin-bottom, 0px);
    }
  }
}
</style>
