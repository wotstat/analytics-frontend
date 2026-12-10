<template>
  <div class="results-tooltip">
    <div class="heading">
      <h4>{{ title }}</h4>
      <RaidCountBadge v-bind="raidCount" />
    </div>
    <div class="outcomes nice-scrollbar">
      <table>
        <tbody v-for="row in displayRows"
          :key="row.key"
          class="outcome"
          :class="{ current: row.current }">
          <tr v-for="(reward, index) in row.rewards" :key="index">
            <RecipeChanceComparisonCells v-if="index === 0 && row.comparison"
              :comparison="row.comparison"
              :rowspan="row.rewards.length" />
            <td v-else-if="index === 0"
              class="chance mt-font"
              :colspan="hasComparison ? 4 : undefined"
              :rowspan="row.rewards.length">
              <span v-if="row.color"
                class="marker"
                :style="{ backgroundColor: row.color }"></span>
              {{ row.chance }}
            </td>
            <td class="icon">
              <GameResource v-if="reward?.hasIcon"
                class="reward-icon"
                :tag="reward.tag"
                :kind="reward.kind"
                :variant="reward.variant"
                hide-vehicle-name />
            </td>
            <td class="name" :class="{ unknown: !reward }">
              {{ reward?.label || 'Награда не распознана' }}
            </td>
            <td class="amount mt-font">{{ reward?.quantity }}</td>
            <td v-if="index === 0 && row.duration !== undefined"
              class="duration mt-font"
              :rowspan="row.rewards.length">
              {{ row.duration }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import GameResource from '../../resources/GameResource.vue'
import { formatRecipeResource } from '../../resources/resourceCatalog'
import type { RaidResource } from '../../utils/recipesQuery'
import RaidCountBadge from '../raidCountBadge/RaidCountBadge.vue'
import RecipeChanceComparisonCells from './RecipeChanceComparisonCells.vue'
import type { formatChanceComparison } from './recipeFormatting'

const props = defineProps<{
  title: string
  raidCount: { count: number, total?: number, isMastered?: boolean, exact?: boolean }
  rows: readonly {
    key: string
    rewards: readonly RaidResource[]
    chance: string
    comparison?: ReturnType<typeof formatChanceComparison>
    duration?: string
    current?: boolean
    color?: string
  }[]
}>()

const hasComparison = computed(() => props.rows.some(row => row.comparison !== undefined))

const displayRows = computed(() => props.rows.map(row => {
  const rewards = row.rewards.map(formatRecipeResource)
  return { ...row, rewards: rewards.length ? rewards : [null] }
}))
</script>

<style scoped lang="scss">
.results-tooltip {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: max-content;
  max-width: calc(100vw - 24px);
  padding: 7px 6px;
  color: var(--raccoon-text);
  font-size: 12px;
  line-height: 1.25;

  .heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 0 0 5px 5px;

    h4 {
      margin: 0;
      font-weight: 600;
      font-size: 14px;
    }
  }

  .outcomes {
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--raccoon-border) transparent;
  }

  table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    overflow: clip;
  }

  td {
    height: 26px;
    padding: 0;
    vertical-align: middle;
  }

  .outcome + .outcome > tr:first-child > td {
    border-block-start: 1px solid transparent;
  }

  .outcome:not(.current) + .outcome:not(.current) > tr:first-child > td {
    border-block-start-color: #e9b38d24;
  }

  .current {
    --recipe-comparison-accent: var(--raccoon-accent-text);

    background: #e9b38d14;

    .chance {
      color: var(--raccoon-accent-text);
    }
  }

  .chance,
  .duration {
    color: var(--raccoon-text-muted);
    font-variant-numeric: tabular-nums;
    text-align: end;
    white-space: nowrap;
  }

  .chance {
    padding-inline: 6px 4px;
    font-size: 14px;
    font-weight: 700;

    &:has(> .marker) {
      position: relative;
      box-sizing: border-box;
      min-inline-size: 60px;
      padding-inline-start: 16px;
    }

    .marker {
      position: absolute;
      inset-inline-start: 6px;
      inset-block-start: 50%;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      translate: 0 -50%;
    }
  }

  .duration {
    padding-inline: 8px 6px;
    font-size: 13px;
  }

  .icon {
    padding-inline-end: 4px;
  }

  .reward-icon {
    width: 26px;
    height: 26px;
    scale: 1.1;
  }

  .name {
    padding-inline-end: 14px;
    overflow-wrap: anywhere;

    &.unknown {
      color: var(--raccoon-text-muted);
    }
  }

  .amount {
    padding-inline-end: 6px;
    font-size: 13px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    text-align: end;
    white-space: nowrap;
  }
}
</style>
