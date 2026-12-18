<template>
  <RecipeCardLink v-if="activeRecipe"
    class="animated-recipe"
    :recipe-id="activeRecipe.recipeId"
    @mouseenter="hovered = true"
    @mouseleave="hovered = false">
    <div class="metadata">
      <span class="recipe-caption">{{ heading }}</span>
      <div class="raid-stats">
        <RecipeChanceChangedBadge v-if="activeRecipe.chanceChange"
          :changed-at="activeRecipe.chanceChange.changedAt"
          :confirmed="activeRecipe.chanceChange.confirmed" />
        <RecipeOpeningLimitBadge v-if="isMastered" :recipe="activeRecipe" />
        <RaidCountBadge
          class="count"
          :count="raidCount"
          :is-mastered
          v-outcome-tooltip:animatedRecipeCount="outcomeStats" />
        <strong class="mt-font">{{ durationLabel }}</strong>
      </div>
    </div>
    <div class="combination">
      <div v-for="([kind, tag, amount, , , variant], slot) in activeResources"
        :key="slot"
        class="slot">
        <span v-if="slot > 0" class="operator">{{ slot === activeRecipe.ingredients.length ? '=' : '+' }}</span>
        <Transition name="resource">
          <GameResource
            :key="JSON.stringify([kind, tag, amount, variant])"
            class="icon"
            :kind
            :tag
            :variant
            :amount
            :center-picture="slot < activeRecipe.ingredients.length"
            show-name-tooltip
            :fallback-label="tag" />
        </Transition>
      </div>
    </div>
  </RecipeCardLink>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import GameResource from '../../resources/GameResource.vue'
import type { RaidRecipe } from '../../utils/recipesQuery'
import RecipeOpeningLimitBadge from '../openingLimitBadge/RecipeOpeningLimitBadge.vue'
import RaidCountBadge from '../raidCountBadge/RaidCountBadge.vue'
import RecipeChanceChangedBadge from '../utils/RecipeChanceChangedBadge.vue'
import { formatRaidDurationRange, type RaidDurationPrecision } from '../utils/recipeFormatting'
import { vOutcomeTooltip } from './tooltips/recipeTooltips'
import RecipeCardLink from './utils/RecipeCardLink.vue'

const props = defineProps<{
  heading: string
  variants: readonly RaidRecipe[]
  minDuration: number
  maxDuration: number
  durationPrecision?: RaidDurationPrecision
  raidCount: number
  isMastered: boolean
  animationTick: number
}>()

const frame = ref(0)
const hovered = ref(false)
const activeRecipe = computed(() => props.variants[frame.value % props.variants.length])
const activeResources = computed(() => {
  const recipe = activeRecipe.value
  if (!recipe) return []
  return [...recipe.ingredients, ...recipe.rewards]
})
const durationLabel = computed(() =>
  formatRaidDurationRange(props.minDuration, props.maxDuration, props.durationPrecision ?? 'hours'))
const outcomeStats = computed(() => ({
  isMastered: props.isMastered,
  outcomeRaids: props.raidCount,
  totalRaids: props.raidCount,
  hasMultipleOutcomes: false,
}))

watch(() => props.animationTick, () => {
  if (!hovered.value && props.variants.length > 1) frame.value++
})
</script>

<style scoped lang="scss">
@use '../../utils/theme';
@use './cardLayout' as card;

.animated-recipe {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px 14px;
  border-radius: 15px;
  background:
    url('./recipe-pattern.png') center top / 100% auto no-repeat,
    theme.$card-gradient;

  .metadata {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    color: var(--raccoon-text-secondary);
    font-size: 12px;

    strong {
      font-size: 14px;
    }

    .raid-stats {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 6px;
      margin-inline-start: auto;

      .count {
        cursor: help;
      }
    }
  }

  .combination {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    align-items: center;
    gap: card.$slot-gap;
    flex: 1;
  }

  .slot {
    @include card.resource-slot;

    position: relative;
  }

  .operator {
    position: absolute;
    inset-block: 0;
    inset-inline-start: -(card.$slot-gap);
    display: grid;
    place-items: center;
    width: card.$slot-gap;
    color: var(--raccoon-operator);
    font-size: 22px;
    font-weight: 700;
    line-height: 1;
  }

  .icon {
    grid-area: 1 / 1;
  }

  .resource-enter-active,
  .resource-leave-active {
    transition: opacity 250ms ease, transform 250ms ease;
  }

  .resource-leave-active {
    pointer-events: none;
  }

  .resource-enter-from {
    opacity: 0;
    transform: translateY(3px);
  }

  .resource-leave-to {
    opacity: 0;
    transform: translateY(-3px);
  }
}
</style>
