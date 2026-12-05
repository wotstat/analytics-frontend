<template>
  <div class="recipe-list" :class="{ 'three-columns': threeColumns }">
    <template v-for="card in cards" :key="card.key">
      <AnimatedRecipeCard v-if="'animation' in card" v-bind="card.animation" />
      <RecipeCard v-else
        :recipe="card.recipe"
        :ingredients="card.ingredients"
        :outcomes="card.outcomes"
        :grouped
        :min-duration="card.minDuration"
        :max-duration="card.maxDuration"
        :result-outcomes="outcomesById.get(card.recipe.recipeId)" />
    </template>
  </div>
</template>

<script setup lang="ts">
import type { RaidRecipe } from '../utils/recipesQuery'
import AnimatedRecipeCard from './recipeCard/AnimatedRecipeCard.vue'
import RecipeCard from './recipeCard/RecipeCard.vue'
import type { RecipeListCard } from './useRecipeCards'

defineProps<{
  cards: readonly RecipeListCard[]
  grouped: boolean
  outcomesById: ReadonlyMap<string, readonly RaidRecipe[]>
  threeColumns?: boolean
}>()
</script>

<style scoped lang="scss">
.recipe-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;

  @container content (width >=680px) {
    --recipe-outcome-row-height: 16px;

    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @container content (width >=980px) {
    &.three-columns,
    &:has(> :nth-child(3)) {
      --recipe-outcome-row-height: 20px;

      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
}
</style>
