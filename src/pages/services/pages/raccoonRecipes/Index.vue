<template>
  <DefineBackground :component="RaccoonRecipesBackground" placement="page" />

  <div class="raccoon-recipes-body">
    <div class="raccoon-recipes-filters">
      <section class="info warning">
        <p>
          Есть два вида рецептов:
        <ul>
          <li><b>Гарантированные</b> - всегда дают один и тот же результат</li>
          <li><b>Случайные</b> - могут давать разные результаты из списка с определённым шансом</li>
        </ul>
        </p>
        <i>Если случайный рецепт открывался мало раз, то его шансы могут иметь большую погрешность</i>
      </section>
      <section class="filters">
        <div class="heading">
          <h2>Фильтры</h2>
          <TipBubbleText
            ref="filterTip"
            bubble-key="raccoon-recipes-filter-slots"
            text="Нажмите на ячейку, чтобы выбрать фильтры."
            :show-bubble="{ type: 'after-open', count: 3 }"
            :auto-extend="{ type: 'after-show-bubble', count: 3, interactSnooze: 1 }" />
        </div>
        <RecipeFilter
          v-model:ingredients="selectedIngredients"
          v-model:rewards="selectedRewards"
          :ingredient-options
          :reward-options
          :empty-rewards-label="emptyRewardsLabel"
          @slot-click="filterTip?.accept()" />
      </section>
      <RaccoonMascot class="raccoon" />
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
          <span v-if="option === 'verified'" class="mode-label" v-verified-tooltip:recipeMode>
            {{ recipeModeDetails.verified.label }}
          </span>
          <span v-else
            class="mode-label"
            v-tooltip:recipeMode="recipeModeDetails[option].description">
            {{ recipeModeDetails[option].label }}
          </span>
        </OptionButtons>
        <span class="count">Всего: {{ recipeCards.length.toLocaleString('ru-RU') }}</span>
        <div class="controls">
          <Checkbox
            v-model="groupSimilar"
            class="group-similar"
            accent-color="#825438"
            checkmark-color="#fff0db">
            Группировать схожие
          </Checkbox>
          <div class="sort">
            <span>Сортировка</span>
            <OptionsSelect
              v-model="sort"
              :options="recipeSortOptions"
              align="right" />
          </div>
        </div>
      </div>
      <p v-if="recipeCards.length === 0" class="empty-results">Нет рецептов по выбранным фильтрам.</p>
      <div v-else class="recipe-list">
        <RecipeCard v-for="card in visibleRecipes"
          :key="card.key"
          :recipe="card.recipe"
          :ingredients="card.ingredients"
          :outcomes="card.outcomes"
          :grouped="groupSimilar"
          :min-duration="card.minDuration"
          :max-duration="card.maxDuration"
          :result-outcomes="randomOutcomesByIngredients.get(JSON.stringify(card.recipe.ingredients))" />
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

  <DefineVerifiedTooltip :arrow-size="7" :offset="7" :viewport-offset="popoverViewportOffset">
    <div class="text-tooltip verified-tooltip">
      <p>Рецепты с одним набором ингредиентов</p>
      <dl>
        <dt>Всегда один результат</dt>
        <dd>от
          <RaidCountBadge :count="verifiedSameRewardMinRaids" />
        </dd>
        <dt>Результаты различаются</dt>
        <dd>от
          <RaidCountBadge :count="verifiedMixedRewardMinRaids" />
        </dd>
      </dl>
    </div>
  </DefineVerifiedTooltip>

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
import { computed, onActivated, onDeactivated, ref, useTemplateRef, watch } from 'vue'
import { DEFAULT_CACHE, isErrorStatus, loading, queryComputed } from '@/db'
import { popoverViewportOffset } from '@/pages/shared/header/useAdditionalHeaderHeight'
import { DISCORD_URL } from '@/shared/external/externalUrl'
import Checkbox from '@/shared/ui/checkbox/Checkbox.vue'
import PageLoader from '@/shared/ui/loaders/pageLoader/PageLoader.vue'
import OptionsSelect from '@/shared/ui/optionsSelect/OptionsSelect.vue'
import TipBubbleText from '@/shared/ui/tipBubble/TipBubbleText.vue'
import DefineBackground from '@/shared/uiKit/pageBackground/DefineBackground.vue'
import { useQueryStorage } from '@/shared/uiKit/queryStorage/useQueryStorage'
import OptionButtons from '@/shared/uiKit/selection/OptionButtons.vue'
import { defineTooltip } from '@/shared/uiKit/tooltip/tooltip'
import RaccoonRecipesBackground from './components/background/RaccoonRecipesBackground.vue'
import RaidCountBadge from './components/recipeCard/RaidCountBadge.vue'
import RecipeCard from './components/recipeCard/RecipeCard.vue'
import RecipeFilter from './components/recipeFilter/RecipeFilter.vue'
import RaccoonMascot from './raccoon/RaccoonMascot.vue'
import { recipeFilterParams, recipeModes, recipeSortOptions } from './recipeFilterParams'
import { isRecommendedRecipe } from './recommendedRecipes'
import { recipeIngredientCost, recipeRewardValue } from './rewardValue'
import { matchesResource, orderMatchingIngredients, splitResourceSelection, type IngredientSlots } from './utils/recipeFilter'
import { getFilterOption, recipeFilterOptions } from './utils/recipeFilterOptions'
import { recipesQuery, type RaidRecipe, type RaidResource } from './utils/recipesQuery'

const recipePageSize = 50
const recipeShiftPageSize = 300
const verifiedSameRewardMinRaids = 3
const verifiedMixedRewardMinRaids = 5
const { DefineTooltip: DefineVerifiedTooltip, vTooltipTarget: vVerifiedTooltip } = defineTooltip()
const filterTip = useTemplateRef('filterTip')

onActivated(() => filterTip.value?.display())
onDeactivated(() => filterTip.value?.hide())

const recipeModeDetails = {
  recommended: {
    label: 'Рекомендации',
    description: 'Полезные рецепты, которые мы отобрали вручную.',
  },
  mastered: {
    label: 'Освоенные',
    description: 'Рецепты, которые игра добавила в раздел «Освоенные».',
  },
  verified: {
    label: 'Проверенные',
  },
  all: {
    label: 'Все',
    description: 'Все записанные варианты результатов, включая случайные награды.',
  },
}

const { params, patch } = useQueryStorage(recipeFilterParams, { history: 'push' })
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

const recipes = queryComputed<RaidRecipe>(() => recipesQuery(params.region.value), {
  cache: DEFAULT_CACHE,
  proxyCache: true,
  settings: { max_execution_time: 10, max_rows_to_read: '100000' },
})

const recipesInMode = computed(() => {
  const { data } = recipes.value
  const mode = recipeMode.value
  if (mode === 'recommended') {
    const recommended = data.filter(isRecommendedRecipe)
    if (!groupSimilar.value) return recommended

    const ingredientKeys = new Set(recommended.map(recipe => JSON.stringify(recipe.ingredients)))
    return data.filter(recipe => ingredientKeys.has(JSON.stringify(recipe.ingredients)))
  }
  if (mode === 'mastered') return data.filter(recipe => recipe.isMastered)
  if (mode === 'verified') {
    return data.filter(({ outcomeRaids, totalRaids }) => {
      const minimumRaids = outcomeRaids === totalRaids ? verifiedSameRewardMinRaids : verifiedMixedRewardMinRaids
      return totalRaids >= minimumRaids
    })
  }
  return data
})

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

const rewardSelection = computed(() => splitResourceSelection(selectedRewards.value))
const recipesWithAllowedRewards = computed(() => {
  const { excluded } = rewardSelection.value
  if (excluded.size === 0) return recipesInMode.value
  return recipesInMode.value.filter(recipe => !recipe.rewards.some(reward => matchesResource(excluded, reward)))
})

const filteredRecipes = computed(() => {
  const slots = selectedIngredients.value.map(splitResourceSelection)
  const { included } = rewardSelection.value
  const matching = new Map<RaidRecipe, readonly RaidResource[]>()

  for (const recipe of recipesWithAllowedRewards.value) {
    if (included.size > 0 && !recipe.rewards.some(reward => matchesResource(included, reward))) continue

    const ingredients = orderMatchingIngredients(recipe.ingredients, slots)
    if (ingredients) matching.set(recipe, ingredients)
  }
  return matching
})

function compareDiscoveryDate(a: RaidRecipe, b: RaidRecipe) {
  return b.discoveredAt - a.discoveredAt
}

function comparePopularity(a: RaidRecipe, b: RaidRecipe) {
  return b.outcomeRaids - a.outcomeRaids
}

const randomOutcomesByIngredients = computed(() => {
  const groups = new Map<string, RaidRecipe[]>()
  for (const recipe of recipes.value.data) {
    if (recipe.outcomeRaids === recipe.totalRaids) continue

    const key = JSON.stringify(recipe.ingredients)
    const group = groups.get(key)
    if (group) group.push(recipe)
    else groups.set(key, [recipe])
  }
  for (const group of groups.values()) group.sort(comparePopularity)
  return groups
})

const sortedRecipes = computed(() => {
  const data = [...filteredRecipes.value.keys()]
  const sortMode = sort.value
  const grouped = groupSimilar.value
  if (sortMode === 'newest') return data.sort(compareDiscoveryDate)
  if (sortMode === 'popular') {
    return data.sort((a, b) => {
      const totalOrder = grouped ? b.totalRaids - a.totalRaids : 0
      return totalOrder || comparePopularity(a, b) || compareDiscoveryDate(a, b)
    })
  }

  const { included } = rewardSelection.value
  const byProbability = sortMode === 'probability'
  const byProfitability = sortMode === 'profitability' || sortMode === 'longest'
  const groupedValues = new Map<string, { numerator: bigint, denominator: bigint }>()
  const valuedRecipes = data.map(recipe => {
    const weight = byProbability ? 1n : recipeRewardValue(recipe.rewards, included, { inSilver: byProfitability })
    const numerator = weight * BigInt(recipe.outcomeRaids)
    const key = grouped ? JSON.stringify(recipe.ingredients) : undefined
    const group = key === undefined ? undefined : groupedValues.get(key)
    if (group) {
      group.numerator += numerator
      return { recipe, value: group }
    }

    const ingredientCost = byProfitability ? recipeIngredientCost(recipe.ingredients) : 1n
    const value = { numerator, denominator: BigInt(recipe.totalRaids) * ingredientCost }
    if (key !== undefined) groupedValues.set(key, value)
    return { recipe, value }
  })

  return valuedRecipes
    .sort((a, b) => {
      const missingValueOrder = Number(a.value.denominator === 0n) - Number(b.value.denominator === 0n)
      if (missingValueOrder) return missingValueOrder

      const valueOrder = a.value.numerator * b.value.denominator - b.value.numerator * a.value.denominator
      if (valueOrder !== 0n) return valueOrder > 0n ? -1 : 1

      const totalOrder = byProbability ? b.recipe.totalRaids - a.recipe.totalRaids : 0
      return totalOrder || comparePopularity(a.recipe, b.recipe) || compareDiscoveryDate(a.recipe, b.recipe)
    })
    .map(({ recipe }) => recipe)
})

const recipeCards = computed(() => {
  const grouped = groupSimilar.value
  const matchingRecipes = filteredRecipes.value
  const cards = new Map<string, {
    key: string
    recipe: RaidRecipe
    ingredients: readonly RaidResource[]
    outcomes: RaidRecipe[]
  }>()

  for (const recipe of sortedRecipes.value) {
    const key = JSON.stringify(grouped ? recipe.ingredients : [recipe.ingredients, recipe.rewards])
    const card = cards.get(key)
    if (card) {
      card.outcomes.push(recipe)
      continue
    }

    const ingredients = matchingRecipes.get(recipe) ?? recipe.ingredients
    cards.set(key, { key, recipe, ingredients, outcomes: [recipe] })
  }

  if (grouped && rewardSelection.value.included.size > 0) {
    for (const recipe of recipesWithAllowedRewards.value) {
      if (matchingRecipes.has(recipe)) continue
      cards.get(JSON.stringify(recipe.ingredients))?.outcomes.push(recipe)
    }
  }

  const result = [...cards.values()].map(card => {
    let minDuration = card.recipe.baseDuration
    let maxDuration = minDuration
    for (const { baseDuration } of card.outcomes) {
      minDuration = Math.min(minDuration, baseDuration)
      maxDuration = Math.max(maxDuration, baseDuration)
    }
    return { ...card, minDuration, maxDuration }
  })
  if (sort.value !== 'longest') return result

  // При равных длительности и числе походов сохраняем порядок по выгодности.
  return result.sort((a, b) => {
    const durationOrder = b.maxDuration - a.maxDuration
    if (durationOrder) return durationOrder
    return grouped ? b.recipe.totalRaids - a.recipe.totalRaids : comparePopularity(a.recipe, b.recipe)
  })
})

const recipeLimit = ref(recipePageSize)
const visibleRecipes = computed(() => recipeCards.value.slice(0, recipeLimit.value))
const remainingRecipes = computed(() => recipeCards.value.length - visibleRecipes.value.length)

watch([params.region, selectedIngredients, selectedRewards, recipeMode, groupSimilar, sort], () => {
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
    color: #fff0db;
  }
}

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

  .info {
    grid-column: 1;
    color: #eee0d5;
    font-size: 16px;

    ul {
      margin: 10px;
      padding-left: 25px;
    }
  }

  .filters {
    grid-column: 1;

    .heading {
      --tip-background-color: #825438;

      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;

      h2 {
        margin: 0;
        font-size: 17px;
      }
    }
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

  .controls {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 4px 16px;
    margin-left: auto;
    color: #dec8b6;
    font-size: 13px;

    .group-similar {
      color: inherit;
    }
  }

  .sort {
    display: flex;
    align-items: center;
    gap: 8px;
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

.verified-tooltip {
  padding: 8px 10px;
  font-size: 13px;

  p {
    margin-bottom: 6px;
    padding-bottom: 6px;
    border-bottom: 1px solid #e9b38d29;
    font-weight: 600;
  }

  dl {
    display: grid;
    grid-template-columns: minmax(0, 1fr) max-content;
    gap: 5px 14px;
    margin: 0;
  }

  dt {
    color: #dec8b6;
  }

  dd {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 4px;
    margin: 0;
    white-space: nowrap;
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
  color: #fff0db;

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
