<template>
  <span
    class="resource mt-font"
    :class="{ 'center-quantity': resource.isCurrency || centerQuantity, 'has-name-tooltip': showNameTooltip }"
    v-tooltip:recipeCardResource="nameTooltip">
    <span v-if="resource.icon"
      class="picture"
      :class="{ layered: resource.overlay }">
      <span class="artwork">
        <img
          :src="resource.icon"
          :alt="resource.label"
          :class="[tag, props.kind]"
          class="icon">
        <img v-if="resource.overlay"
          :src="resource.overlay.icon"
          :class="[resource.overlay.kind, resource.overlay.kind === 'modernization' && `tier-${resource.overlay.tier}`]"
          alt=""
          class="overlay">
      </span>
    </span>
    <span v-else class="unknown" :class="{ named: fallbackLabel }">
      {{ fallbackLabel || '?' }}
    </span>
    <span v-if="quantity" class="quantity">{{ quantity }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { formatResourceAmount, getResource } from './resourceCatalog'

const props = defineProps<{
  tag: string
  amount?: string | number
  quantityLabel?: string
  centerQuantity?: boolean
  showNameTooltip?: boolean
  kind?: string
  variant?: string
  fallbackLabel?: string
}>()

const resource = computed(() => getResource(props.tag, props.kind, props.variant))
const quantity = computed(() => props.quantityLabel ?? formatResourceAmount(props.amount, resource.value))
const nameTooltip = computed(() => ({
  text: resource.value.label || props.fallbackLabel || 'Ресурс не распознан',
  disabled: !props.showNameTooltip,
}))
</script>

<style scoped lang="scss">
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
  .quantity {
    grid-area: 1 / 1;
  }

  .picture {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;

    &:has(+ .quantity) {
      translate: 0 var(--resource-picture-offset, -3px);
    }

    .artwork {
      display: block;
      width: 100%;
      height: 100%;
    }

    &.layered {
      container-type: size;

      .artwork {
        position: relative;
        width: min(100%, calc(100cqh * 4 / 3));
        height: auto;
        aspect-ratio: 4 / 3;
        overflow: var(--resource-artwork-overflow, clip);
      }
    }
  }

  .icon,
  .overlay {
    pointer-events: none;
    user-select: none;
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
      scale: 0.7;
    }

    &.aimingStabilizerBattleBooster {
      scale: 0.75;
    }

    &.camouflageBattleBooster {
      scale: 0.8;
    }

    &.lootbox {
      scale: 0.9;
    }

    &.customization {
      scale: 1.5;
    }
  }

  .overlay {
    position: absolute;

    &.modernization {
      width: 150%;
      top: -31%;
      left: -24%;

      &.tier-3 {
        width: 166%;
        top: -32%;
        left: -20%;
        mask-image: radial-gradient(ellipse 11% 13% at 22% 29%, #000 64%, transparent);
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
    color: #c9b6a8;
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

  .quantity {
    z-index: 1;
    align-self: end;
    justify-self: end;
    max-width: 100%;
    margin-bottom: var(--resource-quantity-margin-bottom, -5px);
    color: #fff0db;
    font-size: var(--resource-quantity-font-size, clamp(12px, 4.4cqw, 14px));
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    text-shadow: var(--resource-quantity-shadow, 0 1px 5px #140b07);
    overflow-wrap: anywhere;
  }

  .unknown.named+.quantity {
    grid-row: 2;
    margin-bottom: 0;
  }

  &.center-quantity .quantity {
    justify-self: center;
  }
}
</style>
