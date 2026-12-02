<template>
  <DefineBackground :component="RaccoonRecipesBackground" placement="page" />

  <div class="raccoon-recipes-body">
    <div class="raccoon-recipes-filters">
      <IngredientFilter
        :model-value="selectedIngredients"
        :options="ingredientOptions"
        v-model:match-mode="ingredientMatchMode"
        :can-match-all
        @update:model-value="updateIngredients" />
      <RaccoonMascot class="raccoon" />
      <ResourceFilter v-if="rewardOptions.length > 0"
        v-model="selectedRewards"
        heading="Результаты"
        :options="rewardOptions"
        show-names
        class="reward-filter" />
    </div>

    <PageLoader v-if="recipes.status === loading" />
    <p v-else-if="isErrorStatus(recipes.status)" class="state">Не удалось загрузить рецепты.</p>
    <p v-else-if="recipes.data.length === 0" class="empty-results">Рецептов пока нет.</p>
    <template v-else>
      <div class="recipe-toolbar">
        <span>Сортировка</span>
        <OptionsSelect
          v-model="sort"
          :options="recipeSortOptions"
          align="right" />
      </div>
      <p v-if="filteredRecipes.length === 0" class="empty-results">Нет рецептов по выбранным фильтрам.</p>
      <div v-else class="recipe-list">
        <RecipeCard v-for="recipe in sortedRecipes"
          :key="JSON.stringify([recipe.ingredients, recipe.rewards])"
          :recipe />
      </div>
    </template>
  </div>

  <section class="data-source">
    <h5>Источник данных</h5>
    <p>Мод WotStat собирает результаты походов енота Матраса у реальных игроков.</p>

    <h6>Повторные рецепты</h6>
    <p>Записи с одинаковым набором ингредиентов и наград объединяются в одну карточку.</p>

    <h6>Первооткрыватель</h6>
    <p>В карточке указан игрок, чей мод первым прислал этот результат.</p>
  </section>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { DEFAULT_CACHE, isErrorStatus, loading, queryComputed } from '@/db'
import PageLoader from '@/shared/ui/loaders/pageLoader/PageLoader.vue'
import OptionsSelect from '@/shared/ui/optionsSelect/OptionsSelect.vue'
import DefineBackground from '@/shared/uiKit/pageBackground/DefineBackground.vue'
import { useQueryStorage } from '@/shared/uiKit/queryStorage/useQueryStorage'
import RaccoonRecipesBackground from './components/background/RaccoonRecipesBackground.vue'
import { baseIngredientOptions, compareResourceOptions, getResource, resourceKey, rewardFilterId, type ResourceFilterOption } from './components/gameResource/resourceCatalog'
import IngredientFilter from './components/ingredientFilter/IngredientFilter.vue'
import RecipeCard from './components/recipeCard/RecipeCard.vue'
import ResourceFilter from './components/resourceFilter/ResourceFilter.vue'
import RaccoonMascot from './raccoon/RaccoonMascot.vue'
import { recipeRewardValue } from './rewardValue'
import { recipeFilterParams, recipeSortOptions } from './utils/recipeFilterParams'
import { recipesQuery, type RaidRecipe } from './utils/recipesQuery'

const ingredientsPerRecipe = 3
const { params, patch } = useQueryStorage(recipeFilterParams, { history: 'push' })
const { ingredients: selectedIngredients, match: ingredientMatchMode, rewards: selectedRewards, sort } = params

const recipes = queryComputed<RaidRecipe>(() => recipesQuery(params.region.value), {
  cache: DEFAULT_CACHE,
  settings: { max_execution_time: 10, max_rows_to_read: '100000' },
})

const canMatchAll = computed(() => selectedIngredients.value.size <= ingredientsPerRecipe)

function modeForSelection(ingredients: Set<string>) {
  const mode = ingredientMatchMode.value
  if (mode === 'all' && ingredients.size > ingredientsPerRecipe) return 'only'
  return mode
}

function updateIngredients(ingredients: Set<string>) {
  patch({ ingredients, match: modeForSelection(ingredients) })
}

watch([selectedIngredients, ingredientMatchMode], ([ingredients, mode]) => {
  const match = modeForSelection(ingredients)
  if (match !== mode) patch({ match }, { history: 'replace' })
}, { immediate: true })

const ingredientOptions = computed(() => {
  const options = new Map<string, ResourceFilterOption>(baseIngredientOptions.map(option => [option.key, option]))

  for (const { ingredients } of recipes.value.data) {
    for (const [kind, tag, , , , variant] of ingredients) {
      const key = resourceKey(kind, tag, variant)
      if (options.has(key)) continue
      const { icon, label, sortOrder } = getResource(tag, kind, variant)
      options.set(key, { key, kind, tag, variant, label: icon ? label : tag, sortOrder })
    }
  }

  return [...options.values()].sort(compareResourceOptions)
})

const rewardOptions = computed(() => {
  const options = new Map<string, ResourceFilterOption>()

  for (const { rewards } of recipes.value.data) {
    for (const [kind, tag, , , , variant] of rewards) {
      const key = rewardFilterId(kind, tag, variant)
      if (options.has(key)) continue
      const { label, sortOrder } = getResource(tag, kind, variant)
      options.set(key, { key, kind, tag, variant, label, sortOrder })
    }
  }

  return [...options.values()].sort(compareResourceOptions)
})

const activeRewards = computed(() => {
  const selection = selectedRewards.value
  if (selection.size === 0) return selection
  return new Set(rewardOptions.value.map(option => option.key).filter(key => selection.has(key)))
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
  const selection = activeRewards.value
  if (selection.size === 0) return data

  return data.filter(({ rewards }) =>
    rewards.some(([kind, tag, , , , variant]) => selection.has(rewardFilterId(kind, tag, variant))))
})

function compareDiscoveryDate(a: RaidRecipe, b: RaidRecipe) {
  return b.discoveredAt - a.discoveredAt
}

const sortedRecipes = computed(() => {
  const data = filteredRecipes.value
  const sortMode = sort.value
  if (sortMode === 'newest') return [...data].sort(compareDiscoveryDate)

  const selection = activeRewards.value
  const valuedRecipes = data.map(recipe => ({
    recipe,
    value: recipeRewardValue(recipe.rewards, selection),
  }))

  return valuedRecipes
    .sort((a, b) => {
      if (sortMode === 'duration') {
        const durationOrder = a.recipe.baseDuration - b.recipe.baseDuration
        if (durationOrder) return durationOrder
      }

      if (a.value === b.value) return compareDiscoveryDate(a.recipe, b.recipe)
      return a.value > b.value ? -1 : 1
    })
    .map(({ recipe }) => recipe)
})
</script>

<style scoped lang="scss">
@use '../statistics/shared/statisticsDataSource.scss';

.raccoon-recipes-body {
  flex-grow: 1;
}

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
    right: 28px;
    width: 60px;
    scale: 1.1;
    transform-origin: center bottom;

    @media (width > 1100px) {
      scale: 1.2;
    }
  }

  .ingredient-filter {
    z-index: 1;
  }

  .reward-filter {
    grid-column: 1 / -1;
  }

  @container content (width >=680px) {
    grid-template-columns: minmax(0, 1fr) min(31%, 315px);
    column-gap: 24px;

    .raccoon {
      grid-column: 2 / 3;
      grid-row: 1 / 2;
      inset: 0;
      width: min(100%, 300px);
      height: 100%;
      margin-inline: auto;
      container: raccoon / size;
      transform-origin: center;
    }
  }
}

.recipe-toolbar {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 8px;
  margin: 34px 0 12px;
  color: #dec8b6;
  font-size: 13px;

  .options-select {
    --options-select-background: #39251d;
    --options-select-active-background: #542d1b;

    color: #fff0db;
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
    &:has(> :nth-child(3)) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
}

.empty-results {
  padding: 56px 10px 64px;
  color: #eee0d5;
  font-size: clamp(20px, 2.4cqw, 26px);
  text-align: center;
  font-weight: bold;
}

.state {
  margin: 20px 0;
}
</style>

<style lang="scss">
.sidebar-layout-container:has(> .content > .raccoon-recipes-body) {
  overflow-x: clip;
}

.sidebar-layout-container>.content:has(> .raccoon-recipes-body) {
  display: flex;
  flex-direction: column;
  min-height: calc(100dvh - var(--header-height) - 2 * var(--content-page-margin));
}

body:has(.raccoon-recipes-filters) #context-menu-root .context-menu-panel {
  --accent-color: #70452f;

  background-color: #39251df0;
  border-color: #825438;
  color: #fff0db;
}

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
