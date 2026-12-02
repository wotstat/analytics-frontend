<template>
  <div class="recipe">
    <div class="metadata">
      <div class="discovery">
        <time :datetime="discoveredAt.toISOString()">{{ formatDiscoveryDate(discoveredAt) }}</time>
        <a v-if="discovererUrl"
          :href="discovererUrl"
          target="_blank"
          rel="noopener noreferrer">
          {{ recipe.discoverer }}
        </a>
        <strong v-else>{{ recipe.discoverer }}</strong>
      </div>
      <strong class="mt-font">{{ formatRaidDuration(recipe.baseDuration) }}</strong>
    </div>

    <div class="combination">
      <div class="ingredients">
        <div v-for="([kind, tag, amount, , , variant], slot) in recipe.ingredients"
          :key="slot"
          class="ingredient">
          <GameResource :tag :kind :variant :amount />
          <span v-if="slot < recipe.ingredients.length - 1" class="operator plus">+</span>
        </div>
      </div>

      <span class="operator equals">=</span>

      <div class="outcomes">
        <div v-for="(outcome, index) in recipe.outcomes"
          :key="index"
          class="outcome">
          <div v-if="outcome.length > 0" class="rewards">
            <div v-for="([kind, tag, amount, , , variant], rewardIndex) in outcome"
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
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { accountLink } from '@/shared/game/domain/wot'
import GameResource from '../gameResource/GameResource.vue'
import type { RaidRecipe } from '../../data/recipesQuery'
import { formatDiscoveryDate, formatRaidDuration } from './recipeFormatting'

const props = defineProps<{ recipe: RaidRecipe }>()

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
    justify-content: space-between;
    gap: 6px 12px;
    flex-wrap: wrap;
    margin-bottom: 8px;
    color: #eee0d5;
    font-size: 12px;

    .discovery {
      display: flex;
      flex-wrap: wrap;
      gap: 2px 6px;
      overflow-wrap: anywhere;

      time {
        color: #ddd0c5;
      }

      a {
        color: inherit;
        font-weight: bolder;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
          text-underline-offset: 2px;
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
    align-items: start;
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

    .outcomes {
      grid-area: result;

      .outcome+.outcome {
        margin-top: 8px;
        padding-top: 8px;
        border-top: 1px dashed #d5ab7c40;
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
        display: block;
        margin: 0;
        color: #c9b6a8;
        font-size: 11px;
        line-height: 1.3;
      }
    }
  }
}
</style>
