<template>
  <div
    class="recipe-list"
    :class="{ 'three-columns': threeColumns, 'compare-chances': compareChances }">
    <template v-for="card in cards" :key="card.key">
      <AnimatedRecipeCard v-if="'animation' in card"
        v-bind="card.animation"
        :animation-tick
        :duration-precision />
      <RecipeCard v-else
        :recipe="card.recipe"
        :ingredients="card.ingredients"
        :outcomes="card.outcomes"
        :grouped
        :compare-chances
        :min-duration="card.minDuration"
        :max-duration="card.maxDuration"
        :duration-precision
        :result-outcomes="outcomesById.get(card.recipe.recipeId)" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { useIntervalFn } from '@vueuse/core'
import { ref, watch } from 'vue'
import type { RaidRecipe } from '../utils/recipesQuery'
import AnimatedRecipeCard from './recipeCard/AnimatedRecipeCard.vue'
import RecipeCard from './recipeCard/RecipeCard.vue'
import type { RecipeListCard } from './useRecipeCards'
import type { RaidDurationPrecision } from './utils/recipeFormatting'

const props = defineProps<{
  cards: readonly RecipeListCard[]
  grouped: boolean
  outcomesById: ReadonlyMap<string, readonly RaidRecipe[]>
  threeColumns?: boolean
  compareChances?: boolean
  durationPrecision?: RaidDurationPrecision
}>()

const animationTick = ref(0)
const { pause, resume } = useIntervalFn(() => { animationTick.value++ }, 1000, { immediate: false })

watch(
  () => props.cards.some(card => 'animation' in card && card.animation.variants.length > 1),
  hasAnimation => hasAnimation ? resume() : pause(),
  { immediate: true },
)
</script>

<style scoped lang="scss">
@use '../utils/layout';
@use './recipeCard/utils/cardLayout' as card;

.recipe-list {
  $extra-height: card.$padding-top + 28px + card.$padding-bottom;

  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;

  > :deep(.recipe-entry) {
    content-visibility: auto;
    contain-intrinsic-block-size: auto (card.$slot-height + $extra-height);

    @media #{card.$large-single-card} {
      contain-intrinsic-block-size: auto (card.$large-slot-height + $extra-height);
    }
  }

  :deep(.combination .quantity) {
    text-wrap: nowrap;
  }

  @media (min-width: layout.$two-column-layout) {
    --recipe-outcome-row-height: 16px;
    --recipe-outcomes-height: 64px;

    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  // При появлении бокового меню для трёх колонок снова нужно больше места.
  @media (1024px <= width <= layout.$sidebar-layout), (min-width: layout.$wide-desktop) {
    &:not(.compare-chances):is(.three-columns, :has(> :nth-child(3))) {
      --recipe-outcome-row-height: initial;
      --recipe-outcomes-height: initial;

      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
}
</style>
