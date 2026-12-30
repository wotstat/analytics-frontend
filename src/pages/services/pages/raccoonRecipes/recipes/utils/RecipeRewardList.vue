<template>
  <div class="reward-list" :class="{ 'aligned-amounts': alignAmounts }">
    <span v-for="(reward, index) in items"
      :key="index"
      class="reward"
      v-tooltip:recipeReward="resourceTooltip(reward)">
      <GameResource v-if="reward.hasIcon"
        class="icon"
        :kind="reward.kind"
        :tag="reward.tag"
        :variant="reward.variant"
        :vehicle-image-size
        hide-vehicle-name />
      <span class="details">
        <span v-if="!iconsOnly || !reward.hasIcon">{{ reward.label || 'Награда не распознана' }}</span>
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
import { resourceTooltip } from '../../resources/utils/resourceTooltip'
import type { RaidResource } from '../../utils/recipesQuery'

const props = defineProps<{
  rewards: readonly RaidResource[]
  alignAmounts?: boolean
  iconsOnly?: boolean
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
  $icon-gap: var(--recipe-reward-icon-gap, 8px);
  $icon-width: var(--recipe-reward-icon-width, 44px);
  $icon-height: var(--recipe-reward-icon-height, 36px);

  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 16px;

  .reward {
    display: flex;
    align-items: center;
    gap: $icon-gap;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .icon {
    flex: none;
    width: $icon-width;
    height: $icon-height;
  }

  .amount {
    margin-inline-start: 0.25em;
    color: var(--raccoon-accent-text);
    white-space: nowrap;
  }

  &.featured-rewards {
    display: grid;
    justify-self: center;
    max-width: 100%;
    gap: 12px;
    font-size: 26px;
    line-height: 1.15;

    .reward {
      gap: 16px;
    }

    .icon {
      width: 184px;
      height: auto;
      aspect-ratio: 4 / 3;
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

    @media (max-width: 700px) {
      font-size: 23px;

      .icon {
        width: 156px;
      }
    }

    @media (max-width: 480px) {
      font-size: 21px;

      .reward {
        gap: 12px;
      }

      .icon {
        width: 104px;
      }
    }
  }

  &.aligned-amounts {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    row-gap: 0;

    .reward {
      display: grid;
      grid-template-columns: $icon-width minmax(0, 1fr);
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
      font-size: var(--recipe-reward-amount-size, 14px);
      font-variant-numeric: tabular-nums;
      line-height: 1.15;
      text-align: end;
    }

    @media (max-width: 480px) {
      row-gap: 4px;

      .reward,
      .empty {
        min-height: $icon-height;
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
        padding-inline-start: calc($icon-width + $icon-gap);
      }
    }
  }
}
</style>
