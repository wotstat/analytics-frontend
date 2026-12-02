<template>
  <DefineBackground :component="RaccoonRecipesBackground" placement="page" />

  <div class="raccoon-recipes-body">
    <div class="raccoon-recipes-filters">
      <section class="warning">
        <h2>ВНИМАНИЕ!</h2>
        <p>
          Если вы не угадали <strong>серверный рецепт</strong>, то енот принесёт
          <strong>случайный</strong> результат, который и записывался на сайт.
        </p>
        <p>Теперь по умолчанию отображаются только освоенные рецепты.</p>
        <br>
        <i>Приношу извинения тем, кто был введен в заблуждение</i>
      </section>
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
        <h2>Рецепты</h2>
        <OptionButtons
          v-model="recipeMode"
          :options="recipeModes"
          class="recipe-modes"
          v-slot="{ option }">
          <span
            class="mode-label"
            v-tooltip:recipeMode="recipeModeDetails[option].description">
            {{ recipeModeDetails[option].label }}
          </span>
        </OptionButtons>
        <span class="count">Всего: {{ filteredRecipes.length.toLocaleString('ru-RU') }}</span>
        <div class="sort">
          <span>Сортировка</span>
          <OptionsSelect
            v-model="sort"
            :options="recipeSortOptions"
            align="right" />
        </div>
      </div>
      <p v-if="filteredRecipes.length === 0" class="empty-results">Нет рецептов по выбранным фильтрам.</p>
      <div v-else class="recipe-list">
        <RecipeCard v-for="recipe in visibleRecipes"
          :key="JSON.stringify([recipe.ingredients, recipe.rewards])"
          :recipe />
      </div>
      <button v-if="remainingRecipes > 0"
        class="load-more"
        type="button"
        @click="loadMoreRecipes">
        Загрузить ещё {{ Math.min(recipePageSize, remainingRecipes) }}
      </button>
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
import { computed, ref, watch } from 'vue'
import { DEFAULT_CACHE, isErrorStatus, loading, queryComputed } from '@/db'
import PageLoader from '@/shared/ui/loaders/pageLoader/PageLoader.vue'
import OptionsSelect from '@/shared/ui/optionsSelect/OptionsSelect.vue'
import DefineBackground from '@/shared/uiKit/pageBackground/DefineBackground.vue'
import { useQueryStorage } from '@/shared/uiKit/queryStorage/useQueryStorage'
import OptionButtons from '@/shared/uiKit/selection/OptionButtons.vue'
import RaccoonRecipesBackground from './components/background/RaccoonRecipesBackground.vue'
import { baseIngredientOptions, compareResourceOptions, getResource, resourceKey, rewardFilterId, type ResourceFilterOption } from './components/gameResource/resourceCatalog'
import IngredientFilter from './components/ingredientFilter/IngredientFilter.vue'
import RecipeCard from './components/recipeCard/RecipeCard.vue'
import ResourceFilter from './components/resourceFilter/ResourceFilter.vue'
import RaccoonMascot from './raccoon/RaccoonMascot.vue'
import { recipeRewardValue } from './rewardValue'
import { recipeFilterParams, recipeModes, recipeSortOptions } from './utils/recipeFilterParams'
import { recipesQuery, type RaidRecipe } from './utils/recipesQuery'

const ingredientsPerRecipe = 3
const recipePageSize = 50
const recipeShiftPageSize = 300
const recipeModeDetails = {
  mastered: {
    label: 'Освоенные',
    description: 'Рецепты, которые игра добавила в раздел «Освоенные».',
  },
  verified: {
    label: 'Проверенные',
    description: 'Рецепты, которые сработали как минимум дважды и во всех записанных походах дали одну и ту же награду.',
  },
  all: {
    label: 'Все',
    description: 'Все записанные варианты результатов, включая случайные награды.',
  },
}

const { params, patch } = useQueryStorage(recipeFilterParams, { history: 'push' })
const {
  ingredients: selectedIngredients,
  match: ingredientMatchMode,
  rewards: selectedRewards,
  mode: recipeModeParam,
  onlyMastered: legacyOnlyMastered,
  sort,
} = params

const recipeMode = computed({
  get: () => recipeModeParam.value ?? (legacyOnlyMastered.value ? 'mastered' : 'all'),
  set: mode => patch({ mode: mode === 'mastered' ? undefined : mode, onlyMastered: true }),
})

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
  const mode = recipeMode.value
  if (selection.size === 0 && mode === 'all') return data

  return data.filter(({ isMastered, outcomeRaids, totalRaids, rewards }) => {
    if (mode === 'mastered' && !isMastered) return false
    if (mode === 'verified' && (outcomeRaids <= 1 || outcomeRaids !== totalRaids)) return false
    return selection.size === 0 ||
      rewards.some(([kind, tag, , , , variant]) => selection.has(rewardFilterId(kind, tag, variant)))
  })
})

function compareDiscoveryDate(a: RaidRecipe, b: RaidRecipe) {
  return b.discoveredAt - a.discoveredAt
}

const sortedRecipes = computed(() => {
  const data = filteredRecipes.value
  const sortMode = sort.value
  if (sortMode === 'newest') return [...data].sort(compareDiscoveryDate)
  if (sortMode === 'popular') {
    return [...data].sort((a, b) => b.outcomeRaids - a.outcomeRaids || compareDiscoveryDate(a, b))
  }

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

const recipeLimit = ref(recipePageSize)
const visibleRecipes = computed(() => sortedRecipes.value.slice(0, recipeLimit.value))
const remainingRecipes = computed(() => filteredRecipes.value.length - visibleRecipes.value.length)

watch([params.region, selectedIngredients, ingredientMatchMode, selectedRewards, recipeMode, sort], () => {
  recipeLimit.value = recipePageSize
})

function loadMoreRecipes(event: MouseEvent) {
  recipeLimit.value += event.shiftKey ? recipeShiftPageSize : recipePageSize
}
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

  .warning {
    grid-column: 1;
    color: #eee0d5;
    font-size: 14px;

    h2 {
      margin: 0 0 10px;
      color: #ffd49c;
      font-size: 17px;
    }

    p+p {
      margin-top: 6px;
    }
  }

  .ingredient-filter {
    grid-column: 1;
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
      grid-row: 1 / 3;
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
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  margin: 42px 0 16px;

  h2 {
    margin: 0;
    font-size: 17px;
  }

  .count {
    color: #dec8b6;
    font-size: 13px;
  }

  .recipe-modes {
    --option-buttons-wrap: nowrap;
    --option-buttons-gap: 2px;
    --option-button-height: 26px;
    --option-button-padding: 0;
    --option-button-font-size: 13px;

    padding: 2px;
    border-radius: 7px;
    background: #1b1411a6;
    border: 1px solid #8254387a;

    :deep(.option) {
      background: transparent;
      color: #dec8b6;

      &.active {
        background: #70452f;
        color: #fff0db;
      }
    }

    .mode-label {
      display: grid;
      place-items: center;
      align-self: stretch;
      padding: 0 8px;
    }
  }

  .sort {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
    color: #dec8b6;
    font-size: 13px;
  }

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

.load-more {
  margin: 16px auto 0;
  padding: 8px 16px;
  border-radius: 8px;
  background-color: #39251d;
  color: #fff0db;
  font-size: 14px;

  &:hover {
    background-color: #542d1b;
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
