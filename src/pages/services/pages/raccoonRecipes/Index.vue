<template>
  <DefineBackground :component="RaccoonRecipesBackground" placement="page" />

  <div class="raccoon-recipes-filters">
    <IngredientFilter
      :model-value="selectedIngredients"
      v-model:match-mode="ingredientMatchMode"
      :can-match-all
      @update:model-value="updateIngredients" />
    <img src="./raccoon/raid.webp" alt="" class="raccoon">
    <ResourceFilter v-if="rewardOptions.length > 0"
      v-model="selectedRewards"
      heading="Результаты"
      :options="rewardOptions"
      show-names
      class="reward-filter" />
  </div>

  <PageLoader v-if="recipes.status === loading" />
  <p v-else-if="isErrorStatus(recipes.status)" class="state">Не удалось загрузить рецепты.</p>
  <p v-else-if="recipes.data.length === 0" class="state">Рецептов пока нет.</p>
  <p v-else-if="filteredRecipes.length === 0" class="state">
    Нет рецептов по выбранным фильтрам.
  </p>
  <div v-else class="recipe-list">
    <RecipeCard v-for="recipe in filteredRecipes"
      :key="JSON.stringify(recipe.ingredients)"
      :recipe />
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { DEFAULT_CACHE, isErrorStatus, loading, queryAsync } from '@/db'
import PageLoader from '@/shared/ui/loaders/pageLoader/PageLoader.vue'
import DefineBackground from '@/shared/uiKit/pageBackground/DefineBackground.vue'
import { useQueryStorage } from '@/shared/uiKit/queryStorage/useQueryStorage'
import RaccoonRecipesBackground from './components/background/RaccoonRecipesBackground.vue'
import { compareResourceOptions, getResource, resourceKey, rewardFilterId, type ResourceFilterOption } from './components/gameResource/resourceCatalog'
import IngredientFilter from './components/ingredientFilter/IngredientFilter.vue'
import RecipeCard from './components/recipeCard/RecipeCard.vue'
import ResourceFilter from './components/resourceFilter/ResourceFilter.vue'
import { recipesQuery, type RaidRecipe } from './data/recipesQuery'
import { recipeFilterParams } from './recipeFilterParams'

const recipes = queryAsync<RaidRecipe>(recipesQuery, {
  cache: DEFAULT_CACHE,
  settings: { max_execution_time: 10, max_rows_to_read: '100000' },
})

const ingredientsPerRecipe = 3
const { params, patch } = useQueryStorage(recipeFilterParams, { history: 'push' })
const { ingredients: selectedIngredients, match: ingredientMatchMode, rewards: selectedRewards } = params

const canMatchAll = computed(() => selectedIngredients.value.size <= ingredientsPerRecipe)

function modeForSelection(ingredients: Set<string>) {
  const mode = ingredientMatchMode.value
  return mode === 'all' && ingredients.size > ingredientsPerRecipe ? 'only' : mode
}

function updateIngredients(ingredients: Set<string>) {
  patch({ ingredients, match: modeForSelection(ingredients) })
}

watch([selectedIngredients, ingredientMatchMode], ([ingredients, mode]) => {
  const match = modeForSelection(ingredients)
  if (match !== mode) patch({ match }, { history: 'replace' })
}, { immediate: true })

const rewardOptions = computed(() => {
  const options = new Map<string, ResourceFilterOption>()
  for (const recipe of recipes.value.data) {
    for (const outcome of recipe.outcomes) {
      for (const [kind, tag, , , , variant] of outcome) {
        const key = rewardFilterId(kind, tag, variant)
        if (options.has(key)) continue
        const { label, sortOrder } = getResource(tag, kind, variant)
        options.set(key, { key, kind, tag, variant, label, sortOrder })
      }
    }
  }
  return [...options.values()].sort(compareResourceOptions)
})

const recipesMatchingIngredients = computed(() => {
  const { data } = recipes.value
  const selection = selectedIngredients.value
  if (selection.size === 0) return data

  const requiredKeys = canMatchAll.value ? [...selection] : []
  const mode = modeForSelection(selection)
  return data.filter(recipe => {
    const keys = recipe.ingredients.map(([kind, tag, , , , variant]) => resourceKey(kind, tag, variant))
    if (mode === 'any') return keys.some(key => selection.has(key))
    if (!requiredKeys.every(key => keys.includes(key))) return false
    return mode === 'all' || keys.every(key => selection.has(key))
  })
})

const filteredRecipes = computed(() => {
  const data = recipesMatchingIngredients.value
  const selection = selectedRewards.value
  if (selection.size === 0 || !rewardOptions.value.some(option => selection.has(option.key))) return data

  return data.filter(recipe => recipe.outcomes.some(outcome =>
    outcome.some(([kind, tag, , , , variant]) => selection.has(rewardFilterId(kind, tag, variant)))))
})
</script>

<style scoped lang="scss">
.raccoon-recipes-filters {
  position: relative;
  display: grid;
  align-items: start;
  row-gap: 20px;
  margin-bottom: 18px;
  margin-top: 20px;

  .raccoon {
    position: absolute;
    top: -58px;
    right: 12px;
    width: 60px;
    pointer-events: none;
  }

  .reward-filter {
    grid-column: 1 / -1;
  }

  @container content (width >=680px) {
    grid-template-columns: minmax(0, 1fr) min(31%, 315px);
    column-gap: 24px;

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

<style lang="scss">
body:has(.raccoon-recipes-filters) #tooltip-root {
  --popover-background-color: #39251d;
  --popover-border-color: #825438;

  .text-tooltip {
    box-sizing: border-box;
    max-width: min(320px, calc(100vw - 22px));
    color: #fff0db;
    line-height: 1.35;
  }
}
</style>
