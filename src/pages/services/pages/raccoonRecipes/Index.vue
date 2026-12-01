<template>
  <DefineBackground :component="RaccoonRecipesBackground" placement="page" />

  <div class="filters">
    <IngredientFilter v-model="selectedIngredients" />
    <img src="./raccoon/raid.webp" alt="" class="raccoon">
  </div>

  <PageLoader v-if="recipes.status === loading" />
  <p v-else-if="isErrorStatus(recipes.status)" class="state">Не удалось загрузить рецепты.</p>
  <p v-else-if="recipes.data.length === 0" class="state">Рецептов пока нет.</p>
  <p v-else-if="filteredRecipes.length === 0" class="state">
    Нет рецептов с выбранными ингредиентами.
  </p>
  <div v-else class="recipe-list">
    <RecipeCard v-for="recipe in filteredRecipes"
      :key="JSON.stringify(recipe.ingredients)"
      :recipe />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { DEFAULT_CACHE, isErrorStatus, loading, queryAsync } from '@/db'
import PageLoader from '@/shared/ui/loaders/pageLoader/PageLoader.vue'
import DefineBackground from '@/shared/uiKit/pageBackground/DefineBackground.vue'
import RaccoonRecipesBackground from './components/background/RaccoonRecipesBackground.vue'
import { resourceKey } from './components/gameResource/resourceCatalog'
import IngredientFilter from './components/ingredientFilter/IngredientFilter.vue'
import RecipeCard from './components/recipeCard/RecipeCard.vue'
import { recipesQuery, type RaidRecipe } from './data/recipesQuery'

const recipes = queryAsync<RaidRecipe>(recipesQuery, {
  cache: DEFAULT_CACHE,
  settings: { max_execution_time: 10, max_rows_to_read: '100000' },
})

const selectedIngredients = ref<string[]>([])
const filteredRecipes = computed(() => {
  const { data } = recipes.value
  const selection = selectedIngredients.value
  if (selection.length === 0) return data
  return data.filter(recipe => {
    const keys = recipe.ingredients.map(([kind, tag, , , , variant]) => resourceKey(kind, tag, variant))
    return selection.every(key => keys.includes(key))
  })
})
</script>

<style scoped lang="scss">
.filters {
  position: relative;
  display: grid;
  align-items: start;
  margin-bottom: 18px;
  margin-top: 20px;

  .raccoon {
    position: absolute;
    top: -58px;
    right: 12px;
    width: 60px;
    pointer-events: none;
  }

  @container content (width >=680px) {
    grid-template-columns: minmax(0, 1fr) min(31%, 315px);
    gap: 24px;

    .raccoon {
      position: static;
      justify-self: center;
      width: min(100%, 300px);
      margin-top: -34px;
    }
  }
}

.recipe-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;

  @container content (width >=680px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @container content (width >=980px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.state {
  margin: 20px 0;
}
</style>
