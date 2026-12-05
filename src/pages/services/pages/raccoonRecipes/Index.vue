<template>
  <DefineBackground :component="RaccoonRecipesBackground" placement="page" />

  <div class="raccoon-recipes-body">
    <RecipeFilters
      v-model:ingredients="selectedIngredients"
      v-model:rewards="selectedRewards"
      :ingredient-options
      :reward-options
      :empty-rewards-label />

    <PageLoader v-if="recipes.status === loading" />
    <p v-else-if="isErrorStatus(recipes.status)" class="state">Не удалось загрузить рецепты.</p>
    <p v-else-if="recipes.data.length === 0" class="empty-results">Рецептов пока нет.</p>
    <template v-else>
      <RecipeToolbar
        v-model:mode="recipeMode"
        v-model:group-similar="groupSimilar"
        v-model:sort="sort"
        :count="recipeCards.length" />
      <p v-if="recipeCards.length === 0" class="empty-results">Нет рецептов по выбранным фильтрам.</p>
      <div v-else class="recipe-list">
        <template v-for="card in visibleRecipes" :key="card.key">
          <AnimatedRecipeCard v-if="'animation' in card" v-bind="card.animation" />
          <RecipeCard v-else
            :recipe="card.recipe"
            :ingredients="card.ingredients"
            :outcomes="card.outcomes"
            :grouped="groupSimilar"
            :min-duration="card.minDuration"
            :max-duration="card.maxDuration"
            :result-outcomes="outcomesById.get(card.recipe.recipeId)" />
        </template>
      </div>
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
    :loading="recipes.status === loading"
    :failed="isErrorStatus(recipes.status)"
    :region="params.region.value"
    :share-url
    @close="closeRecipe" />

  <section class="data-source">
    <h5>Источник данных</h5>
    <p>Мод WotStat собирает результаты походов енота Матраса у реальных игроков.</p>

    <h6>Повторные рецепты</h6>
    <p>Галочка «Группировать схожие» объединяет результаты походов с одинаковыми ингредиентами в одну карточку.</p>

    <h6>Первооткрыватель</h6>
    <p>Наведите на дату в карточке, чтобы увидеть игрока, чей мод первым прислал этот результат.</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onActivated, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { isErrorStatus, loading, queryComputed } from '@/db'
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
import RecipeToolbar from './recipes/RecipeToolbar.vue'
import AnimatedRecipeCard from './recipes/recipeCard/AnimatedRecipeCard.vue'
import RecipeCard from './recipes/recipeCard/RecipeCard.vue'
import RecipeDetailsModal from './recipes/recipeDetails/RecipeDetailsModal.vue'
import { useRecipeCards } from './recipes/useRecipeCards'
import { recipeQueryKey, readRecipeId } from './utils/recipeUrl'
import { recipesQuery, recipesQueryOptions, type RaidRecipe } from './utils/recipesQuery'

const recipePageSize = 50
const recipeShiftPageSize = 300

const { params, patch, flush } = useQueryStorage(recipeParams, { history: 'push' })
const {
  rewards: storedRewards,
  mode: recipeMode,
  groupSimilar,
  sort,
} = params

const selectedIngredients = computed({
  get: (): IngredientSlots => [params.ingredient1.value, params.ingredient2.value, params.ingredient3.value],
  set: ([ingredient1, ingredient2, ingredient3]) => { patch({ ingredient1, ingredient2, ingredient3 }) },
})

const recipes = queryComputed<RaidRecipe>(() => recipesQuery(params.region.value), recipesQueryOptions)

const ingredientOptions = computed(() => recipeFilterOptions(recipes.value.data, 'ingredients'))
const rewardOptions = computed(() => recipeFilterOptions(recipes.value.data, 'rewards'))
const emptyRewardsLabel = computed(() => recipes.value.status === loading
  ? 'Загрузка результатов…'
  : 'Нет доступных результатов.')

const selectedRewards = computed({
  get: () => {
    const selection = storedRewards.value
    if (selection.size === 0) return selection
    return new Set([...selection].filter(key => getFilterOption(rewardOptions.value, key)))
  },
  set: selection => { storedRewards.value = selection },
})

const { cards: recipeCards, outcomesById } = useRecipeCards(() => recipes.value.data, {
  ingredients: selectedIngredients,
  rewards: selectedRewards,
  mode: recipeMode,
  grouped: groupSimilar,
  sort,
})

const route = useRoute()
const router = useRouter()
const catalogUrl = computed(() => {
  const { [recipeQueryKey]: _, ...query } = route.query
  return router.resolve({ path: route.path, query }).fullPath
})
const recipeId = computed(() => readRecipeId(route.query[recipeQueryKey], route.hash))
const selectedOutcomes = computed(() => outcomesById.value.get(recipeId.value ?? '') ?? [])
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

  if (route.query[recipeQueryKey]) {
    patch({ recipe: undefined }, { history: 'replace' })
    await flush('recipe')
  }

  if (route.hash) await router.replace(catalogUrl.value)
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
@use '../statistics/shared/statisticsDataSource.scss';

.data-source {
  border-color: #e9b38d29;
  color: #dec8b6;

  h5,
  h6 {
    color: #fff7ec;
  }
}

.raccoon-recipes-body {
  flex-grow: 1;
}

.recipe-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;

  @container content (width >=680px) {
    --recipe-outcome-row-height: 16px;

    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @container content (width >=980px) {
    &:has(> :nth-child(3)) {
      --recipe-outcome-row-height: 20px;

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

.recommendation-invite {
  max-inline-size: 80ch;
  margin: 32px auto 24px;
  color: #fff0db;
  font-size: 14px;
  line-height: 1.25;
  text-align: center;
  text-wrap: balance;

  a {
    color: #f2c99e;
    overflow-wrap: anywhere;
    text-decoration: underline;
    text-underline-offset: 0.14em;

    &:hover {
      color: #fff0db;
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
  color: #fff7ec;

  .mobile-menu .indicator {
    background-color: #e9b38d17;
  }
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
