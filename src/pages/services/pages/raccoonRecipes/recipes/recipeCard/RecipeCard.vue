<template>
  <RecipeCardLink class="recipe" :recipe-id="recipe.recipeId">
    <div class="metadata">
      <time
        class="discovery recipe-caption"
        :class="{ 'has-discoverer': recipe.discoverer }"
        :datetime="discoveredAt.toISOString()"
        v-discoverer-tooltip="{ nickname: recipe.discoverer, profileUrl: discovererUrl }">
        {{ formatDiscoveryDate(discoveredAt) }}
      </time>
      <div class="raid-stats">
        <RaidCountBadge
          class="count"
          v-bind="raidCount"
          v-outcome-tooltip:recipeOutcomeCount="outcomeStats" />
        <strong class="mt-font">{{ durationLabel }}</strong>
      </div>
    </div>

    <div class="combination" :class="{ grouped: groupedOutcomes.length > 0 }">
      <div class="ingredients">
        <div v-for="([kind, tag, amount, , , variant], slot) in ingredients"
          :key="slot"
          class="ingredient">
          <GameResource
            :tag
            :kind
            :variant
            :amount
            show-name-tooltip
            :fallback-label="tag" />
          <span v-if="slot < ingredients.length - 1" class="operator plus">+</span>
        </div>
      </div>

      <span class="operator equals">=</span>

      <div v-if="groupedOutcomes.length > 0"
        ref="result"
        class="outcomes nice-scrollbar"
        :class="{ 'has-results-tooltip': hasResultsTooltip }"
        v-results-tooltip:recipeCardResult="resultsTooltip">
        <div v-for="outcome in groupedOutcomes" :key="JSON.stringify(outcome.rewards)" class="outcome">
          <span class="outcome-chance mt-font">{{ formatOutcomeChance(outcome.outcomeRaids, outcome.totalRaids) }}</span>
          <div v-if="outcome.rewards.length > 0" class="outcome-rewards">
            <GameResource v-for="([kind, tag, amount, , , variant], rewardIndex) in outcome.rewards"
              :key="rewardIndex"
              class="compact-reward"
              :tag
              :kind
              :variant
              :amount
              :quantity-label="amount === '1' ? '1' : undefined"
              hide-vehicle-name
              :fallback-label="tag || 'Награда не распознана'" />
          </div>
          <span v-else class="unknown-outcome">Награда не распознана</span>
        </div>
      </div>
      <div v-else
        ref="result"
        class="result"
        :class="{ 'has-results-tooltip': hasResultsTooltip }"
        v-results-tooltip:recipeCardResult="resultsTooltip">
        <div v-if="recipe.rewards.length > 0" class="rewards">
          <div v-for="([kind, tag, amount, , , variant], rewardIndex) in recipe.rewards"
            :key="rewardIndex"
            class="reward">
            <GameResource
              :tag
              :kind
              :variant
              :amount
              :show-name-tooltip="!hasResultsTooltip"
              :fallback-label="tag || 'Награда не распознана'" />
          </div>
        </div>
        <p v-else class="detail">Награда не распознана</p>
        <span v-if="!recipe.isMastered && individualStats.hasMultipleOutcomes"
          class="chance mt-font">
          {{ formatOutcomeChance(recipe.outcomeRaids, recipe.totalRaids) }}
        </span>
      </div>
    </div>
  </RecipeCardLink>
</template>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { accountLink } from '@/shared/game/domain/wot'
import GameResource from '../../resources/GameResource.vue'
import type { RaidRecipe, RaidResource } from '../../utils/recipesQuery'
import RaidCountBadge from '../raidCountBadge/RaidCountBadge.vue'
import { formatDiscoveryDate, formatOutcomeChance, formatRaidDurationRange } from '../utils/recipeFormatting'
import { vDiscovererTooltip, vOutcomeTooltip, vResultsTooltip } from './tooltips/recipeTooltips'
import RecipeCardLink from './utils/RecipeCardLink.vue'

const props = defineProps<{
  recipe: RaidRecipe
  ingredients: readonly RaidResource[]
  outcomes: readonly RaidRecipe[]
  grouped: boolean
  minDuration: number
  maxDuration: number
  resultOutcomes?: readonly RaidRecipe[]
}>()

const individualStats = computed(() => {
  const { isMastered, outcomeRaids, totalRaids } = props.recipe
  return { isMastered, outcomeRaids, totalRaids, hasMultipleOutcomes: outcomeRaids < totalRaids }
})

const durationLabel = computed(() => formatRaidDurationRange(props.minDuration, props.maxDuration))

const groupedOutcomes = computed(() => {
  if (props.outcomes.length < 2) return []

  return [...props.outcomes].sort((a, b) => b.outcomeRaids - a.outcomeRaids)
})

const outcomeStats = computed(() => {
  if (!props.grouped) return individualStats.value

  const { totalRaids } = props.recipe
  return {
    isMastered: props.outcomes.some(outcome => outcome.isMastered),
    outcomeRaids: totalRaids,
    totalRaids,
    hasMultipleOutcomes: false,
  }
})

const raidCount = computed(() => {
  const { outcomeRaids, totalRaids, hasMultipleOutcomes, isMastered } = outcomeStats.value
  return { count: outcomeRaids, total: hasMultipleOutcomes ? totalRaids : undefined, isMastered }
})

const result = useTemplateRef<HTMLElement>('result')
const hasResultsTooltip = computed(() => (props.resultOutcomes?.length ?? 0) > 1)
const resultsTooltip = computed(() => ({
  anchor: result.value,
  current: groupedOutcomes.value.length > 0 ? undefined : props.recipe,
  outcomes: props.resultOutcomes ?? [],
  raidCount: raidCount.value,
}))

const discoveredAt = computed(() => new Date(props.recipe.discoveredAt))
const discovererUrl = computed(() => {
  const { discoverer, discovererId } = props.recipe
  if (discovererId === 0) return undefined
  return accountLink(discovererId, encodeURIComponent(discoverer), 'RU')
})
</script>

<style scoped lang="scss">
@use '../../theme';
@use './cardLayout' as card;

.recipe {
  $inline-padding: 14px;
  $scrollbar-space: $inline-padding - 3px;

  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: 100%;
  padding: 12px $inline-padding 14px;
  border-radius: 15px;
  background:
    url('./recipe-pattern.png') center top / 100% auto no-repeat,
    theme.$card-gradient;

  .metadata {
    display: flex;
    align-items: center;
    gap: 6px 12px;
    flex-wrap: wrap;
    margin-bottom: 8px;
    color: var(--raccoon-text-secondary);
    font-size: 12px;

    .discovery {
      white-space: nowrap;

      &.has-discoverer {
        cursor: help;
      }
    }

    .raid-stats {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      flex-wrap: wrap;
      gap: 6px;
      margin-inline-start: auto;
      white-space: nowrap;

      .count {
        cursor: help;
      }
    }

    strong {
      font-size: 14px;
    }
  }

  .combination {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr) card.$slot-gap) minmax(0, 1fr) auto minmax(0, 1fr);
    grid-template-areas: 'ingredients ingredients ingredients ingredients ingredients equals result';
    align-items: center;
    flex: 1;

    &.grouped {
      grid-template-columns: minmax(0, 1fr) auto fit-content(44%);
      grid-template-areas: 'ingredients equals result';

      .operator.equals {
        padding-inline: 12px 14px;

        @media #{card.$large-single-card} {
          padding-inline-end: 20px;
        }
      }
    }

    .ingredient,
    .reward {
      @include card.resource-slot;
    }

    .ingredients {
      display: grid;
      grid-area: ingredients;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: card.$slot-gap;

      .ingredient {
        min-width: 0;
        position: relative;
      }
    }

    .operator {
      box-sizing: border-box;
      display: grid;
      place-items: center;
      padding-block-end: 5px;
      color: var(--raccoon-operator);
      font-size: 22px;
      font-weight: 700;
      line-height: 1;

      &.plus {
        position: absolute;
        inset-block: 0;
        inset-inline-end: -(card.$slot-gap);
        width: card.$slot-gap;
      }

      &.equals {
        grid-area: equals;
        padding-inline: 12px;
        height: card.$slot-height;

        @media #{card.$large-single-card} {
          height: card.$large-slot-height;
        }
      }
    }

    .has-results-tooltip {
      cursor: help;
    }

    .outcomes {
      display: grid;
      grid-area: result;
      grid-template-columns: max-content minmax(0, 1fr);
      grid-auto-rows: var(--recipe-outcome-row-height, 20px);
      align-content: safe center;
      column-gap: 2px;
      block-size: var(--recipe-outcomes-height, 60px);
      min-inline-size: 0;
      margin-block: -6px;
      margin-inline-end: -$scrollbar-space;
      padding-inline-end: $scrollbar-space;
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: var(--raccoon-border) transparent;
      font-size: 14px;

      @media #{card.$large-single-card} {
        block-size: 80px;
      }

      &:focus {
        outline: none;
      }

      .outcome {
        display: grid;
        grid-column: 1 / -1;
        grid-template-columns: subgrid;
        align-items: center;
      }

      .outcome-chance {
        justify-self: end;
        color: var(--raccoon-text-muted);
        font-variant-numeric: tabular-nums;
        line-height: 1;
        white-space: nowrap;
      }

      .outcome-rewards {
        display: flex;
        align-self: stretch;
        gap: 6px;
        min-width: 0;
        min-height: 0;
        overflow-x: auto;
        scrollbar-width: none;
        content-visibility: auto;
      }

      .compact-reward {
        --resource-picture-offset: 0px;
        --resource-quantity-margin-bottom: 0px;

        display: flex;
        flex: none;
        align-items: center;
        gap: 2px;
        width: auto;

        :deep(.picture) {
          width: 24px;
          overflow: clip;
        }

        :deep(.picture .artwork) {
          max-width: 22px;
          scale: 1.35;
        }

        :deep(.quantity) {
          align-self: center;
          max-width: none;
          font-size: inherit;
          line-height: 1;
          white-space: nowrap;
        }

        :deep(.unknown.named) {
          max-width: 48px;
          padding: 0;
          font-size: inherit;
          text-align: left;
          white-space: nowrap;
          text-overflow: ellipsis;
          display: block;
        }
      }

      .unknown-outcome {
        overflow: hidden;
        color: theme.$placeholder;
        line-height: 1;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
    }

    .result {
      grid-area: result;
      display: grid;
      grid-template-columns: minmax(0, 1fr);

      >* {
        grid-area: 1 / 1;
      }

      .rewards {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;

        .reward {
          flex: 1 1 64px;
          min-width: 0;
        }
      }

      .detail {
        margin: 0;
        color: theme.$placeholder;
        font-size: 11px;
        line-height: 1.3;

        &:has(+ .chance) {
          grid-row: 2;
        }
      }

      .chance {
        z-index: 1;
        align-self: start;
        justify-self: end;
        color: var(--raccoon-text);
        font-size: 14px;
        line-height: 1.2;
        font-variant-numeric: tabular-nums;
        text-shadow: 0 1px 5px theme.$text-shadow;
        white-space: nowrap;
      }
    }
  }
}
</style>
