<template>
  <DefineBackground
    :component="RaccoonRecipesBackground"
    background-key="raccoon-recipes"
    placement="page" />

  <div class="raccoon-recipes-body">
    <RecipeFilters
      v-model:ingredients="selectedIngredients"
      v-model:rewards="selectedRewards"
      :ingredient-options
      :reward-options
      :empty-rewards-label />

    <RecipeRebalanceNotice v-if="showRebalanceNotice"
      :region
      :changed-recipes-location />

    <RecipeToolbar
      v-model:mode="recipeMode"
      v-model:group-similar="groupSimilar"
      v-model:sort="sort"
      :show-group-similar="!compareChances"
      :show-favorites="favoriteIds.length > 0"
      :count="recipeGroups.status === success ? recipeCards.length : undefined" />

    <PageLoader v-if="recipeGroups.status === loading" />
    <p v-else-if="isErrorStatus(recipeGroups.status)" class="state">Не удалось загрузить рецепты.</p>
    <p v-else-if="recipes.length === 0" class="empty-results">
      {{ compareChances ? 'Изменений пока не найдено.' : 'Рецептов пока нет.' }}
    </p>
    <template v-else>
      <p v-if="recipeCards.length === 0" class="empty-results">Нет рецептов по выбранным фильтрам.</p>
      <RecommendedRecipes v-else-if="recipeMode === 'recommended'"
        :cards="visibleRecipes"
        :grouped="groupSimilar"
        :outcomes-by-id />
      <RecipeCardGrid v-else
        :cards="visibleRecipes"
        :grouped="effectiveGrouping"
        :compare-chances
        :outcomes-by-id />
      <button v-if="remainingRecipes > 0"
        class="load-more"
        type="button"
        @click="loadMoreRecipes">
        Загрузить ещё {{ Math.min(recipePageSize, remainingRecipes) }}
      </button>
      <p v-if="recipeMode === 'recommended'" class="recipe-invite">
        <a href="/install?preset=analytics" target="_blank" rel="noopener noreferrer">Установите мод</a> чтобы
        автоматически делиться результатами своих походов.
        <br>
        <br>
        Нашли рецепт, который считаете выгодным? Напишите мне в
        <a :href="DISCORD_URL" target="_blank" rel="noopener">Discord</a>
        или на почту <a href="mailto:support@wotstat.info">support@wotstat.info</a>.
        Я рассмотрю возможность добавить его в рекомендации.
      </p>
    </template>
  </div>

  <RecipeDetailsModal v-bind="recipeDetails" @close="closeRecipe" />

  <section class="data-source divider">
    <h5>Источник данных</h5>
    <p>
      Мод WotStat собирает результаты походов енота Матраса у реальных игроков. Выборка дополняется данными от
      пользователей модпака <a href="https://lebwa.tv/hub/raccoon-recipes#credits" target="_blank"
        rel="noopener noreferrer">LeBwa</a>.
    </p>

    <h6>Повторные рецепты</h6>
    <p>Галочка «Группировать схожие» объединяет результаты походов с одинаковыми ингредиентами в одну карточку.</p>

    <h6>Первооткрыватель</h6>
    <p>Наведите на дату в карточке, чтобы увидеть игрока, чей мод первым прислал этот результат.</p>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { isErrorStatus, loading, queryComputed, success } from '@/db'
import { usePageMeta } from '@/meta/pageMeta'
import { DISCORD_URL } from '@/shared/external/externalUrl'
import PageLoader from '@/shared/ui/loaders/pageLoader/PageLoader.vue'
import DefineBackground from '@/shared/uiKit/pageBackground/DefineBackground.vue'
import { useQueryStorage } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { closeTooltip, displayedTooltips } from '@/shared/uiKit/tooltip/tooltip'
import RaccoonRecipesBackground from './background/RaccoonRecipesBackground.vue'
import RecipeFilters from './filters/RecipeFilters.vue'
import { getFilterOption, recipeFilterOptions } from './filters/recipeFilterOptions'
import { recipeMetaTags, summarizeRecipe } from './meta/utils/recipeMetaData'
import { recipeParams, useIngredientSlots } from './utils/recipeParams'
import RecipeCardGrid from './recipes/RecipeCardGrid.vue'
import RecipeRebalanceNotice from './recipes/RecipeRebalanceNotice.vue'
import RecipeToolbar from './recipes/RecipeToolbar.vue'
import RecommendedRecipes from './recipes/RecommendedRecipes.vue'
import { provideRecipeFavorites } from './recipes/favorites/useRecipeFavorites'
import RecipeDetailsModal from './recipes/recipeDetails/RecipeDetailsModal.vue'
import { useRecipeDetails, useRecipeRoute } from './recipes/recipeDetails/useRecipeDetails'
import { useRecipeCards } from './recipes/useRecipeCards'
import { recipeModeQueryKey } from './utils/recipeUrl'
import {
  expandRaidRecipeGroups, recipeFilterResourcesQuery, recipeGroupsQuery, recipesQueryOptions,
  type RaidRecipeGroup, type RecipeFilterResource,
} from './utils/recipesQuery'

const recipePageSize = 50
const recipeShiftPageSize = 300
const showRebalanceNotice = false

const { params, patch } = useQueryStorage(recipeParams, { history: 'push' })
const {
  region,
  rewards: storedRewards,
  mode: recipeMode,
  groupSimilar,
  sort,
} = params

const { ids: favoriteIds } = provideRecipeFavorites(region, recipeMode)
watch([recipeMode, favoriteIds], ([mode, ids]) => {
  if (mode !== 'favorites' || ids.length > 0) return
  patch({ mode: 'verified' }, { history: 'replace' })
}, { immediate: true })

const compareChances = computed(() => recipeMode.value === 'changed')
const effectiveGrouping = computed(() => compareChances.value || groupSimilar.value)

const selectedIngredients = useIngredientSlots()

const recipeGroups = queryComputed<RaidRecipeGroup>(() => {
  if (recipeMode.value === 'favorites')
    return recipeGroupsQuery(region.value, { recipeIds: favoriteIds.value })
  return recipeGroupsQuery(region.value, recipeMode.value)
}, recipesQueryOptions)
const recipes = computed(() => expandRaidRecipeGroups(recipeGroups.value.data))

const filterResources = queryComputed<RecipeFilterResource>(() =>
  recipeFilterResourcesQuery(region.value), recipesQueryOptions)
const ingredientOptions = computed(() => recipeFilterOptions(filterResources.value.data, 'ingredients'))
const rewardOptions = computed(() => recipeFilterOptions(filterResources.value.data, 'rewards'))
const emptyRewardsLabel = computed(() => {
  const { status } = filterResources.value
  if (status === loading) return 'Загрузка результатов…'
  if (isErrorStatus(status)) return 'Не удалось загрузить результаты.'
  return 'Нет доступных результатов.'
})

const selectedRewards = computed({
  get: () => {
    const selection = storedRewards.value
    if (selection.size === 0 || filterResources.value.status !== success) return selection
    return new Set([...selection].filter(key => getFilterOption(rewardOptions.value, key)))
  },
  set: selection => { storedRewards.value = selection },
})

const { cards: recipeCards, outcomesById } = useRecipeCards(() => recipes.value, {
  ingredients: selectedIngredients,
  rewards: selectedRewards,
  mode: recipeMode,
  grouped: effectiveGrouping,
  sort,
})

const { recipeId, catalogLocation, catalogUrl, closeRecipe } = useRecipeRoute()
const changedRecipesLocation = computed(() => ({
  ...catalogLocation.value,
  query: { ...catalogLocation.value.query, [recipeModeQueryKey]: 'changed' },
}))
const listedOutcomes = computed(() => outcomesById.value.get(recipeId.value ?? ''))
const recipeDetails = useRecipeDetails(recipeId, region, listedOutcomes)
const recipeMeta = computed(() => summarizeRecipe(recipeDetails.value.outcomes))
usePageMeta(() => recipeMeta.value ? recipeMetaTags(recipeMeta.value) : {})

watch(recipeId, id => {
  if (id === undefined) return
  for (const [group, tooltip] of displayedTooltips.value) {
    if (tooltip.trigger.closest('.recipe-list')) closeTooltip(group)
  }
})

const recipeLimit = ref(recipePageSize)
const visibleRecipes = computed(() => recipeCards.value.slice(0, recipeLimit.value))
const remainingRecipes = computed(() => recipeCards.value.length - visibleRecipes.value.length)

watch(catalogUrl, () => {
  recipeLimit.value = recipePageSize
})

function loadMoreRecipes(event: MouseEvent) {
  recipeLimit.value += event.shiftKey ? recipeShiftPageSize : recipePageSize
}
</script>

<style scoped lang="scss">
@use './utils/theme';
@use './utils/layout';
@use './utils/footer';

.divider,
:deep(.divider),
:global(.recipe-filter-panel .divider),
:global(.raccoon-recipes-tooltip .divider) {
  border-color: #e9b38d29;
}

.raccoon-recipes-body :deep(.recipe-caption) {
  color: #ddd0c5;
}

.raccoon-recipes-body {
  @include theme.palette;

  flex-grow: 1;

  :deep(.rebalance-notice + .recipe-toolbar) {
    margin-block-start: 20px;
  }
}

.load-more {
  margin: 16px auto 0;
  padding: 8px 16px;
  border-radius: 8px;
  background-color: var(--raccoon-surface);
  color: var(--raccoon-text);
  font-size: 14px;

  &:hover {
    background-color: var(--raccoon-surface-hover);
  }
}

.empty-results {
  padding: 56px 10px 64px;
  color: var(--raccoon-text-secondary);
  font-size: 20px;
  text-align: center;
  font-weight: bold;

  @media (min-width: layout.$wide-desktop) {
    font-size: 26px;
  }
}

.state {
  margin: 20px 0;
}
</style>

<style lang="scss">
@use './utils/theme';

.raccoon-recipes-tooltip {
  @include theme.palette;

  --popover-background-color: var(--raccoon-surface);
  --popover-border-color: var(--raccoon-border);

  .text-tooltip {
    box-sizing: border-box;
    max-width: min(320px, calc(100vw - 22px));
    overflow-wrap: anywhere;
    color: var(--raccoon-text);
    line-height: 1.35;
  }
}

.sidebar-layout-container:has(> .content > .raccoon-recipes-body) {
  overflow-x: clip;
}

.sidebar-layout-container>.content:has(> .raccoon-recipes-body) {
  display: flex;
  flex-direction: column;
  min-height: calc(100dvh - var(--header-height) - 2 * var(--content-page-margin));
  color: theme.$title;

  .mobile-menu .indicator {
    background-color: #e9b38d17;
  }
}
</style>
