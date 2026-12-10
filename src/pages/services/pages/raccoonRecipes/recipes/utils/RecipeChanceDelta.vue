<template>
  <span v-if="amount !== '0'"
    class="delta mt-font"
    :class="{ positive: value > 0, negative: value < 0 }">
    <TriangleUp class="direction" />
    <span class="amount">{{ amount }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import TriangleUp from '@/pages/services/pages/onslaught/leaderboard/assets/triangle-up.svg'
import { formatChanceValue } from './recipeFormatting'

const props = defineProps<{ value: number }>()
const amount = computed(() => formatChanceValue(Math.abs(props.value)))
</script>

<style scoped lang="scss">
.delta {
  display: grid;
  grid-column: span 2;
  grid-template-columns: subgrid;
  justify-self: stretch;
  align-items: center;
  color: var(--raccoon-text-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;

  .amount {
    grid-column: 2;
    justify-self: start;
  }

  &.positive {
    color: #62f44d;
  }

  &.negative {
    color: #ff6168;

    .direction {
      rotate: 180deg;
    }
  }

  .direction {
    grid-column: 1;
    justify-self: center;
    width: .65em;
    height: .65em;
  }
}
</style>
