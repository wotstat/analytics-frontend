<template>
  <span class="resource mt-font" :class="{ currency: resource.isCurrency }">
    <img v-if="resource.icon"
      :src="resource.icon"
      :alt="resource.label"
      :class="tag"
      class="icon">
    <span v-else class="unknown">?</span>
    <span v-if="quantity" class="quantity">{{ quantity }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { formatResourceAmount, getResource } from './resourceCatalog'

const props = defineProps<{
  tag: string
  amount?: string | number
  kind?: string
  variant?: string
}>()

const resource = computed(() => getResource(props.tag, props.kind, props.variant))
const quantity = computed(() => formatResourceAmount(props.amount, resource.value.isCurrency))
</script>

<style scoped lang="scss">
.resource {
  display: grid;
  grid-template-rows: var(--game-resource-height, auto);
  justify-items: center;
  width: min(100%, var(--game-resource-width, 72px));
  margin-inline: auto;

  .icon,
  .unknown,
  .quantity {
    grid-area: 1 / 1;
  }

  .icon {
    width: 100%;
    height: var(--game-resource-height, auto);
    object-fit: contain;

    &.equipCoin {
      scale: 0.9;
    }

    &.gold,
    &.credits {
      scale: 1.15;
    }

    &.nyLootboxFragment {
      scale: 1.15;
      transform: translateY(5%);
    }

    &.recertificationForm {
      scale: 0.9;
    }

    &.demountKit {
      scale: 0.9;
      transform: translateY(5%);
    }

    &.booster_xp {
      scale: 0.95;
    }
  }

  .unknown {
    align-self: center;
    color: #c9b6a8;
    font-size: 20px;
  }

  .quantity {
    z-index: 1;
    align-self: end;
    justify-self: end;
    max-width: 100%;
    margin-bottom: -5px;
    color: #fff0db;
    font-size: clamp(12px, 4.4cqw, 14px);
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    text-shadow: 0 1px 5px #140b07;
    overflow-wrap: anywhere;
  }

  &.currency .quantity {
    justify-self: center;
  }
}
</style>
