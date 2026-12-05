<template>
  <div class="reward-list" :class="{ 'aligned-amounts': alignAmounts }">
    <span v-for="(reward, index) in items"
      :key="index"
      class="reward"
      v-resource-tooltip:recipeReward="reward">
      <GameResource v-if="reward.hasIcon"
        class="icon"
        :kind="reward.kind"
        :tag="reward.tag"
        :variant="reward.variant"
        :vehicle-image-size
        hide-vehicle-name />
      <span class="details">
        <span>{{ reward.label || 'Награда не распознана' }}</span>
        <b v-if="!hideSingleAmount || reward.quantity" class="amount mt-font">
          {{ reward.quantity }}
        </b>
        <slot v-if="index === items.length - 1" name="footer" />
      </span>
    </span>
    <span v-if="items.length === 0" class="empty">
      <span>Награда не распознана</span>
      <slot name="footer" />
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import GameResource from '../../resources/GameResource.vue'
import { formatRecipeResource } from '../../resources/resourceCatalog'
import { vResourceTooltip } from '../../resources/tooltip/resourceTooltip'
import type { RaidResource } from '../../utils/recipesQuery'

const props = defineProps<{
  rewards: readonly RaidResource[]
  alignAmounts?: boolean
  hideSingleAmount?: boolean
  vehicleImageSize?: 'preview' | 'shop'
}>()

const items = computed(() => props.rewards.map(reward => {
  const item = formatRecipeResource(reward)
  if (props.hideSingleAmount && reward[2] === '1') item.quantity = ''
  return item
}))
</script>

<style scoped lang="scss">
.reward-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 16px;

  .reward {
    display: flex;
    align-items: center;
    gap: var(--recipe-reward-icon-gap, 8px);
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .icon {
    flex: none;
    width: var(--recipe-reward-icon-width, 44px);
    height: var(--recipe-reward-icon-height, 36px);
  }

  .amount {
    margin-inline-start: 0.25em;
    color: #f2c99e;
    white-space: nowrap;
  }

  &.featured-rewards {
    --recipe-reward-icon-width: clamp(96px, 26vw, 184px);
    --recipe-reward-icon-height: calc(var(--recipe-reward-icon-width) * 0.75);

    display: grid;
    justify-self: center;
    max-width: 100%;
    gap: 12px;
    font-size: clamp(21px, 4vw, 26px);
    line-height: 1.15;

    .reward {
      gap: clamp(12px, 2vw, 24px);
    }

    .details {
      display: grid;
      min-width: 0;
      gap: 4px;
    }

    .amount {
      margin: 0;
      font-size: 1.4em;
      white-space: normal;
    }
  }

  &.aligned-amounts {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    row-gap: 0;

    .reward {
      display: grid;
      grid-template-columns: var(--recipe-reward-icon-width, 44px) minmax(0, 1fr);
    }

    .icon {
      overflow: clip;

      :deep(.artwork) {
        scale: 1.25;
      }
    }

    .details {
      display: grid;
      grid-column: 2;
      grid-template-columns: minmax(0, 1fr) max-content;
      align-items: baseline;
      gap: 8px;
    }

    .amount {
      margin-inline-start: 0;
      font-size: var(--recipe-result-number-size);
      font-variant-numeric: tabular-nums;
      line-height: 1.15;
      text-align: end;
    }

    @media (max-width: 480px) {
      row-gap: 4px;

      .reward,
      .empty {
        min-height: var(--recipe-reward-icon-height);
      }

      .icon {
        height: 100%;
      }

      .details {
        row-gap: 2px;
      }

      .empty {
        display: grid;
        align-content: center;
        gap: 2px;
        padding-inline-start: calc(var(--recipe-reward-icon-width) + var(--recipe-reward-icon-gap));
      }
    }
  }
}
</style>
