<template>
  <RecipeCardLink class="recipe" :recipe-id="recipe.recipeId">
    <div class="metadata">
      <time
        class="discovery"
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
.recipe {
  --recipe-inline-padding: 14px;

  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  container-type: inline-size;
  height: 100%;
  padding: 12px var(--recipe-inline-padding) 14px;
  border-radius: 15px;
  background:
    url('./recipe-pattern.png') center top / 100% auto no-repeat,
    linear-gradient(180deg, #39251de8, #241a16f5);

  .metadata {
    display: flex;
    align-items: center;
    gap: 6px 12px;
    flex-wrap: wrap;
    margin-bottom: 8px;
    color: #eee0d5;
    font-size: 12px;

    .discovery {
      color: #ddd0c5;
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
    --recipe-slot-gap: 12px;
    --recipe-content-height: clamp(50px, 14cqw, 75px);

    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr) var(--recipe-slot-gap)) minmax(0, 1fr) auto minmax(0, 1fr);
    grid-template-areas: 'ingredients ingredients ingredients ingredients ingredients equals result';
    align-items: center;
    flex: 1;

    &.grouped {
      grid-template-columns: minmax(0, 1fr) auto fit-content(44%);
      grid-template-areas: 'ingredients equals result';

      .operator.equals {
        padding-inline: 12px clamp(14px, 4cqw, 20px);
      }
    }

    .ingredient,
    .reward,
    .equals {
      height: var(--recipe-content-height);
    }

    .ingredient,
    .reward {
      display: grid;
      grid-template: minmax(0, 1fr) / min(100%, clamp(68px, 18.5cqw, 100px));
      justify-content: center;
    }

    .ingredients {
      display: grid;
      grid-area: ingredients;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--recipe-slot-gap);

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
      color: #cdb5a3;
      font-size: 22px;
      font-weight: 700;
      line-height: 1;

      &.plus {
        position: absolute;
        inset-block: 0;
        inset-inline-end: calc(-1 * var(--recipe-slot-gap));
        width: var(--recipe-slot-gap);
      }

      &.equals {
        grid-area: equals;
        padding-inline: 12px;
      }
    }

    .has-results-tooltip {
      cursor: help;
    }

    .outcomes {
      --outcome-row-height: var(--recipe-outcome-row-height, 20px);
      --outcomes-height: round(down, calc(var(--recipe-content-height) + 14px), var(--outcome-row-height));
      --outcomes-scrollbar-space: calc(var(--recipe-inline-padding) - 3px);

      display: grid;
      grid-area: result;
      grid-template-columns: max-content minmax(0, 1fr);
      grid-auto-rows: var(--outcome-row-height);
      align-content: safe center;
      column-gap: 2px;
      block-size: var(--outcomes-height);
      min-inline-size: 0;
      margin-block: calc((var(--recipe-content-height) - var(--outcomes-height)) / 2);
      margin-inline-end: calc(-1 * var(--outcomes-scrollbar-space));
      padding-inline-end: var(--outcomes-scrollbar-space);
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: #825438 transparent;
      font-size: 14px;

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
        color: #dec8b6;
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
        color: #c9b6a8;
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
        color: #c9b6a8;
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
        color: #fff0db;
        font-size: clamp(12px, 4.4cqw, 14px);
        line-height: 1.2;
        font-variant-numeric: tabular-nums;
        text-shadow: 0 1px 5px #140b07;
        white-space: nowrap;
      }
    }
  }
}
</style>
