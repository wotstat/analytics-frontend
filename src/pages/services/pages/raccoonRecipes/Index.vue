<template>
  <DefineBackground :component="RaccoonRecipesBackground" placement="page" />

  <div class="raccoon-recipes-body">
    <RecipeFilters
      v-model:ingredients="selectedIngredients"
      v-model:rewards="selectedRewards"
      :ingredient-options
      :reward-options
      :empty-rewards-label />

    <RecipeRebalanceNotice :region="params.region.value" :changed-recipes-location />

    <RecipeToolbar
      v-model:mode="recipeMode"
      v-model:group-similar="groupSimilar"
      v-model:sort="sort"
      :show-group-similar="!compareChances"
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
      <p v-if="recipeMode === 'recommended'" class="recommendation-invite">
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

  <RecipeDetailsModal
    :display="recipeId !== undefined"
    :outcomes="selectedOutcomes"
    :loading="!listedOutcomes && linkedRecipe.status === loading"
    :failed="!listedOutcomes && isErrorStatus(linkedRecipe.status)"
    :region="params.region.value"
    :share-url
    @close="closeRecipe" />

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
import { computed, onActivated, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { isErrorStatus, loading, queryComputed, success } from '@/db'
import { usePageMeta } from '@/meta/pageMeta'
import { DISCORD_URL } from '@/shared/external/externalUrl'
import PageLoader from '@/shared/ui/loaders/pageLoader/PageLoader.vue'
import DefineBackground from '@/shared/uiKit/pageBackground/DefineBackground.vue'
import { useQueryStorage } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { closeTooltip, displayedTooltips } from '@/shared/uiKit/tooltip/tooltip'
import RaccoonRecipesBackground from './background/RaccoonRecipesBackground.vue'
import RecipeFilters from './filters/RecipeFilters.vue'
import type { IngredientSlots } from './filters/matchIngredients'
import { getFilterOption, recipeFilterOptions } from './filters/recipeFilterOptions'
import { recipeMetaTags, summarizeRecipe } from './meta/utils/recipeMetaData'
import { recipeParams } from './recipeParams'
import RecipeCardGrid from './recipes/RecipeCardGrid.vue'
import RecipeRebalanceNotice from './recipes/RecipeRebalanceNotice.vue'
import RecipeToolbar from './recipes/RecipeToolbar.vue'
import RecommendedRecipes from './recipes/RecommendedRecipes.vue'
import RecipeDetailsModal from './recipes/recipeDetails/RecipeDetailsModal.vue'
import { compareOutcomeChance } from './recipes/sort/sortRecipes'
import { useRecipeCards } from './recipes/useRecipeCards'
import { recipeModeQueryKey, recipeQueryKey, readRecipeId } from './utils/recipeUrl'
import {
  expandRaidRecipeGroups, recipeFilterResourcesQuery, recipeGroupsQuery, recipesQueryOptions,
  type RaidRecipeGroup, type RecipeFilterResource,
} from './utils/recipesQuery'

const recipePageSize = 50
const recipeShiftPageSize = 300

const { params, patch, flush } = useQueryStorage(recipeParams, { history: 'push' })
const {
  rewards: storedRewards,
  mode: recipeMode,
  groupSimilar,
  sort,
} = params
const compareChances = computed(() => recipeMode.value === 'changed')
const effectiveGrouping = computed(() => compareChances.value || groupSimilar.value)

const selectedIngredients = computed({
  get: (): IngredientSlots => [params.ingredient1.value, params.ingredient2.value, params.ingredient3.value],
  set: ([ingredient1, ingredient2, ingredient3]) => { patch({ ingredient1, ingredient2, ingredient3 }) },
})

const recipeGroups = queryComputed<RaidRecipeGroup>(() =>
  recipeGroupsQuery(params.region.value, recipeMode.value), recipesQueryOptions)
const recipes = computed(() => expandRaidRecipeGroups(recipeGroups.value.data))

const filterResources = queryComputed<RecipeFilterResource>(() =>
  recipeFilterResourcesQuery(params.region.value), recipesQueryOptions)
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

const route = useRoute()
const router = useRouter()
const catalogLocation = computed(() => {
  const { [recipeQueryKey]: _, ...query } = route.query
  return { path: route.path, query }
})
const catalogUrl = computed(() => router.resolve(catalogLocation.value).fullPath)
const changedRecipesLocation = computed(() => ({
  ...catalogLocation.value,
  query: { ...catalogLocation.value.query, [recipeModeQueryKey]: 'changed' },
}))
const recipeId = computed(() => readRecipeId(route.query[recipeQueryKey]))
const listedOutcomes = computed(() => outcomesById.value.get(recipeId.value ?? ''))
const linkedRecipe = queryComputed<RaidRecipeGroup>(() => {
  const id = recipeId.value
  return id === undefined || listedOutcomes.value ? null : recipeGroupsQuery(params.region.value, { recipeId: id })
}, recipesQueryOptions)
const selectedOutcomes = computed(() => {
  if (listedOutcomes.value) return listedOutcomes.value
  const groups = linkedRecipe.value.data.filter(group => group.recipeId === recipeId.value && group.region === params.region.value)
  return expandRaidRecipeGroups(groups).sort(compareOutcomeChance)
})
const recipeMeta = computed(() => summarizeRecipe(selectedOutcomes.value))
usePageMeta(() => recipeMeta.value ? recipeMetaTags(recipeMeta.value) : {})

onActivated(() => {
  // Открытый рецепт задаёт ссылка, даже если queryStorage запомнил предыдущий.
  if (!route.query[recipeQueryKey]) patch({ recipe: undefined }, { history: 'replace' })
})

const shareUrl = computed(() => {
  const region = params.region.value
  const query = { [recipeQueryKey]: recipeId.value, region: region === 'RU' ? undefined : region }
  const { href } = router.resolve({ path: route.path, query })
  return new URL(href, window.location.origin).href
})

watch(recipeId, id => {
  if (id === undefined) return
  for (const [group, tooltip] of displayedTooltips.value) {
    if (tooltip.trigger.closest('.recipe-list')) closeTooltip(group)
  }
})

async function closeRecipe() {
  if (router.options.history.state.back === catalogUrl.value) return router.back()
  patch({ recipe: undefined }, { history: 'replace' })
  await flush('recipe')
}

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
@use './theme';
@use './layout';
@use '../statistics/shared/statisticsDataSource.scss';

.divider,
:deep(.divider),
:global(.recipe-filter-panel .divider),
:global(.raccoon-recipes-tooltip .divider) {
  border-color: #e9b38d29;
}

.raccoon-recipes-body :deep(.recipe-caption) {
  color: #ddd0c5;
}

.data-source {
  color: theme.$text-muted;

  h5,
  h6 {
    color: #fff7ec;
  }

  a {
    color: var(--raccoon-accent-text);
    text-decoration: underline;
    text-underline-offset: 0.14em;

    &:hover {
      color: var(--raccoon-text);
    }
  }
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

.recommendation-invite {
  max-inline-size: 80ch;
  margin: 32px auto 24px;
  color: var(--raccoon-text);
  font-size: 14px;
  line-height: 1.25;
  text-align: center;
  text-wrap: balance;

  a {
    color: var(--raccoon-accent-text);
    overflow-wrap: anywhere;
    text-decoration: underline;
    text-underline-offset: 0.14em;

    &:hover {
      color: var(--raccoon-text);
    }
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
@use './theme';

.raccoon-recipes-tooltip {
  @include theme.palette;

  --popover-background-color: var(--raccoon-surface);
  --popover-border-color: var(--raccoon-border);

  .text-tooltip {
    box-sizing: border-box;
    max-width: min(320px, calc(100vw - 22px));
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
  color: #fff7ec;

  .mobile-menu .indicator {
    background-color: #e9b38d17;
  }
}
</style>
