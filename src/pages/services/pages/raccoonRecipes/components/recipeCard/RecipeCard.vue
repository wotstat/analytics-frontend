<template>
  <div class="recipe">
    <div class="metadata">
      <time
        class="discovery"
        :class="{ 'has-discoverer': recipe.discoverer }"
        :datetime="discoveredAt.toISOString()"
        v-discoverer-tooltip="{ nickname: recipe.discoverer, profileUrl: discovererUrl }">
        {{ formatDiscoveryDate(discoveredAt) }}
      </time>
      <div class="raid-stats">
        <span
          class="count mt-font"
          v-outcome-tooltip:recipeOutcomeCount.instant="outcomeStats">
          <Checkmark v-if="recipe.isMastered" class="mastered-mark" />
          <PlayerIcon class="player-icon" />
          <p>
            <span>{{ formatOutcomeCount(recipe.outcomeRaids) }}</span>
            <span v-if="hasMultipleOutcomes" class="count-total"> из {{ formatOutcomeCount(recipe.totalRaids) }}</span>
          </p>
        </span>
        <strong class="mt-font">{{ formatRaidDuration(recipe.baseDuration) }}</strong>
      </div>
    </div>

    <div class="combination">
      <div class="ingredients">
        <div v-for="([kind, tag, amount, , , variant], slot) in ingredients"
          :key="slot"
          class="ingredient">
          <GameResource
            :tag
            :kind
            :variant
            :amount
            :fallback-label="tag" />
          <span v-if="slot < ingredients.length - 1" class="operator plus">+</span>
        </div>
      </div>

      <span class="operator equals">=</span>

      <div class="result">
        <div v-if="recipe.rewards.length > 0" class="rewards">
          <div v-for="([kind, tag, amount, , , variant], rewardIndex) in recipe.rewards"
            :key="rewardIndex"
            class="reward">
            <GameResource
              :tag
              :kind
              :variant
              :amount
              :fallback-label="tag || 'Награда не распознана'" />
          </div>
        </div>
        <p v-else class="detail">Награда не распознана</p>
        <span v-if="!recipe.isMastered && hasMultipleOutcomes"
          class="chance mt-font">
          {{ formatOutcomeChance(recipe.outcomeRaids, recipe.totalRaids) }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { accountLink } from '@/shared/game/domain/wot'
import Checkmark from '@/shared/uiKit/contextMenu/assets/checkmark.bold.svg'
import GameResource from '../gameResource/GameResource.vue'
import type { RaidRecipe, RaidResource } from '../../utils/recipesQuery'
import PlayerIcon from './player.svg'
import { vDiscovererTooltip } from './recipeDiscovererTooltip'
import { formatDiscoveryDate, formatOutcomeChance, formatOutcomeCount, formatRaidDuration } from './recipeFormatting'
import { vOutcomeTooltip } from './recipeOutcomeTooltip'

const props = defineProps<{
  recipe: RaidRecipe
  ingredients: readonly RaidResource[]
}>()

const hasMultipleOutcomes = computed(() => props.recipe.outcomeRaids < props.recipe.totalRaids)
const outcomeStats = computed(() => {
  const { isMastered, outcomeRaids, totalRaids } = props.recipe
  return { isMastered, outcomeRaids, totalRaids, hasMultipleOutcomes: hasMultipleOutcomes.value }
})

const discoveredAt = computed(() => new Date(props.recipe.discoveredAt))
const discovererUrl = computed(() => {
  const { discoverer, discovererId } = props.recipe
  if (discovererId === 0) return undefined
  return accountLink(discovererId, encodeURIComponent(discoverer), 'RU')
})
</script>

<style scoped lang="scss">
.recipe {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  container-type: inline-size;
  height: 100%;
  padding: 12px 14px 14px;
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
      gap: 6px;
      margin-inline-start: auto;
      white-space: nowrap;

      .count {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 1px 6px;
        border-radius: 5px;
        background: #714b3ba6;
        font-weight: bold;
        cursor: help;

        .count-total {
          color: #dec8b6;
          font-weight: 500;
        }

        .player-icon {
          width: 11px;
          height: 11px;
        }

        .mastered-mark {
          width: 10px;
          height: 10px;
          fill: #b7e7aa;
        }
      }
    }

    strong {
      font-size: 14px;
    }
  }

  .combination {
    --recipe-slot-gap: 12px;

    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr) var(--recipe-slot-gap)) minmax(0, 1fr) auto minmax(0, 1fr);
    grid-template-areas: 'ingredients ingredients ingredients ingredients ingredients equals result';
    align-items: center;
    flex: 1;

    .ingredient,
    .reward,
    .equals {
      height: clamp(50px, 14cqw, 75px);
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
      display: grid;
      place-items: center;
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
