<template>
  <ModalWindow
    title="Рецепт енота Матраса"
    class="recipe-details-modal deep-nice-scrollbar-transparent"
    margin-block-start="8px"
    :display
    @close="emit('close')">
    <template #controls>
      <LabelButton v-if="discovery"
        class="copy-link"
        :text="copyLabel"
        @click="copy(shareUrl)" />
    </template>
    <template v-if="isMastered || showIngredients" #header-content>
      <div v-if="isMastered && discovery" class="recipe-badges">
        <RecipeMasteredBadge />
        <RecipeOpeningLimitBadge :recipe="discovery" />
      </div>
      <div v-if="showIngredients" class="ingredients">
        <template v-for="(ingredient, slot) in ingredients" :key="slot">
          <IngredientPlus v-if="slot > 0" class="ingredient-plus" />
          <div class="ingredient" v-resource-tooltip:recipeDetailIngredient="ingredient">
            <GameResource
              class="picture"
              :tag="ingredient.tag"
              :kind="ingredient.kind"
              :variant="ingredient.variant"
              :quantity-label="ingredient.quantity"
              center-quantity
              hide-vehicle-name />
            <span class="name mt-font">{{ ingredient.label || 'Неизвестный ингредиент' }}</span>
          </div>
        </template>
      </div>
    </template>

    <PageLoader v-if="loading" />
    <p v-else-if="failed" class="state">Не удалось загрузить рецепт.</p>
    <p v-else-if="!discovery" class="state">Рецепт не найден.</p>
    <div v-else class="recipe-details">
      <section :class="hasSingleOutcome ? 'single-result' : 'results'">
        <div class="results-heading">
          <h2 v-if="hasSingleOutcome">{{ discovery.rewards.length > 1 ? 'Награды за поход' : 'Награда за поход' }}</h2>
          <h2 v-else>Результаты походов</h2>
          <RecipeChanceChangedBadge v-if="discovery.chanceChange"
            :changed-at="discovery.chanceChange.changedAt"
            :confirmed="discovery.chanceChange.confirmed"
            show-label />
          <span v-if="showLowRaidCount"
            class="low-raid-count"
            v-tooltip:recipeLowRaidCount="lowRaidCountTooltip">
            <img src="../utils/raid-warning.png" alt="">
            Мало походов
          </span>
          <div v-if="showResultsView || showComparisonToggle" class="results-controls">
            <button v-if="showComparisonToggle"
              type="button"
              class="delta-toggle"
              :class="{ active: compareChances }"
              v-tooltip:recipeChanceComparison="comparisonTooltip"
              @click="compareChances = !compareChances">
              <span class="delta-icon">
                <DeltaIcon width="14" height="14" />
              </span>
            </button>
            <OptionButtons v-if="showResultsView"
              v-model="resultsView"
              :options="resultsViews"
              class="results-view" />
          </div>
        </div>
        <RecipeRewardList v-if="hasSingleOutcome"
          class="featured-rewards mt-font"
          :rewards="discovery.rewards"
          vehicle-image-size="shop" />
        <RecipeOutcomeChart v-else-if="showResultsView && resultsView === 'График'"
          :recipe-id="discovery.recipeId"
          :region />
        <table v-else :class="{ comparison: showComparison }">
          <tbody>
            <tr v-for="row in rows" :key="row.key">
              <RecipeChanceComparisonCells v-if="row.comparison" :comparison="row.comparison" />
              <td v-else class="chance mt-font" :colspan="showComparison ? 4 : undefined">{{ row.chance }}</td>
              <td class="outcome-rewards">
                <RecipeRewardList :rewards="row.rewards" vehicle-image-size="shop" align-amounts>
                  <template #footer>
                    <span class="outcome-stats mt-font">
                      <b v-if="!showComparison">{{ row.chance }}</b>
                      <span>{{ row.duration }}</span>
                      <span class="raid-count">
                        <PlayerIcon /> {{ row.count }}
                      </span>
                    </span>
                  </template>
                </RecipeRewardList>
              </td>
              <td class="duration mt-font">{{ row.duration }}</td>
              <td class="outcome-count mt-font">
                <span class="raid-count">
                  <PlayerIcon /> {{ row.count }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <RecipeAverageRewards v-if="outcomes.length > 1" :outcomes />

      <dl class="metadata">
        <div>
          <dt>Всего походов</dt>
          <dd>
            <span class="raid-count">
              <PlayerIcon /> {{ discovery.totalRaids.toLocaleString('ru-RU') }}
            </span>
          </dd>
        </div>
        <div>
          <dt>Длительность</dt>
          <dd>{{ duration }}</dd>
        </div>
        <div>
          <dt>Первое открытие</dt>
          <dd>{{ formatDiscoveryDate(new Date(discovery.discoveredAt)) }}</dd>
        </div>
        <div>
          <dt>Первооткрыватель</dt>
          <dd>
            <a v-if="profileUrl"
              :href="profileUrl"
              target="_blank"
              rel="noopener noreferrer">
              {{ discovery.discoverer }}
            </a>
            <template v-else>{{ discovererName }}</template>
          </dd>
        </div>
      </dl>
    </div>
  </ModalWindow>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useClipboard } from '@vueuse/core'
import { accountLink } from '@/shared/game/domain/wot'
import { isLiveRegion, type QueryRegion } from '@/shared/game/domain/region/regions'
import PageLoader from '@/shared/ui/loaders/pageLoader/PageLoader.vue'
import ModalWindow from '@/shared/ui/modalWindow/ModalWindow.vue'
import LabelButton from '@/shared/ui/modalWindow/buttons/LabelButton.vue'
import OptionButtons from '@/shared/uiKit/selection/OptionButtons.vue'
import type { TextTooltipValue } from '@/shared/uiKit/tooltip/types'
import DeltaIcon from '@/pages/services/pages/statistics/maps/metrics/delta.svg'
import GameResource from '../../resources/GameResource.vue'
import { formatRecipeResource } from '../../resources/resourceCatalog'
import { vResourceTooltip } from '../../resources/tooltip/resourceTooltip'
import IngredientPlus from '../../utils/ingredient-plus.svg'
import type { RaidRecipe } from '../../utils/recipesQuery'
import { verifiedSameRewardMinRaids } from '../modes/recipeModes'
import RecipeOpeningLimitBadge from '../openingLimitBadge/RecipeOpeningLimitBadge.vue'
import RecipeChanceChangedBadge from '../utils/RecipeChanceChangedBadge.vue'
import RecipeChanceComparisonCells from '../utils/RecipeChanceComparisonCells.vue'
import RecipeMasteredBadge from '../utils/RecipeMasteredBadge.vue'
import RecipeRewardList from '../utils/RecipeRewardList.vue'
import PlayerIcon from '../utils/player.svg'
import {
  formatChanceComparison,
  formatDiscoveryDate,
  formatOutcomeChance,
  formatRaidDuration,
  formatRaidDurationRange,
} from '../utils/recipeFormatting'
import RecipeAverageRewards from './RecipeAverageRewards.vue'
import RecipeOutcomeChart from './outcomeChart/RecipeOutcomeChart.vue'

const chanceConfidenceZ = 1.15 // 75%-й доверительный интервал
const maxChanceError = 0.2
const outcomeChartRaidThreshold = 100
const resultsViews = ['Таблица', 'График'] as const
const comparisonTooltip = {
  text: 'Сравнить шансы до и после изменения',
  class: 'raccoon-recipes-tooltip',
} satisfies TextTooltipValue

const props = defineProps<{
  display: boolean
  outcomes: readonly RaidRecipe[]
  loading: boolean
  failed: boolean
  region: QueryRegion
  shareUrl: string
}>()
const emit = defineEmits<{ close: [] }>()

const { copy, copied, text } = useClipboard({ legacy: true })
const copyLabel = computed(() => {
  if (copied.value && text.value === props.shareUrl) return 'Ссылка скопирована'
  return 'Скопировать ссылку'
})

const discovery = computed(() => {
  if (!props.outcomes.length) return undefined
  return props.outcomes.reduce((first, next) => next.discoveredAt < first.discoveredAt ? next : first)
})
const ingredients = computed(() => discovery.value?.ingredients.map(formatRecipeResource) ?? [])
const showIngredients = computed(() => !props.loading && !props.failed && ingredients.value.length > 0)
const isMastered = computed(() => props.outcomes.some(outcome => outcome.isMastered))
const hasSingleOutcome = computed(() => props.outcomes.length === 1)

const resultsView = ref<typeof resultsViews[number]>('Таблица')
const compareChances = ref(false)
const showComparisonToggle = computed(() =>
  !hasSingleOutcome.value && discovery.value?.chanceChange !== undefined && resultsView.value === 'Таблица')
const showComparison = computed(() => showComparisonToggle.value && compareChances.value)
const showResultsView = computed(() => {
  const totalRaids = discovery.value?.totalRaids ?? 0
  return props.outcomes.length > 1 && totalRaids > outcomeChartRaidThreshold
})

watch([() => props.display, () => props.region, () => discovery.value?.recipeId], () => {
  resultsView.value = 'Таблица'
  compareChances.value = false
})

const discovererName = computed(() => {
  const name = discovery.value?.discoverer
  if (name === 'MANUAL INSERT') return 'Ручная запись'
  return name || 'Неизвестен'
})
const profileUrl = computed(() => {
  const first = discovery.value
  if (!first?.discovererId || !first.discoverer || !isLiveRegion(props.region)) return undefined
  return accountLink(first.discovererId, encodeURIComponent(first.discoverer), props.region)
})
const duration = computed(() => {
  const durations = props.outcomes.map(outcome => outcome.baseDuration)
  return formatRaidDurationRange(Math.min(...durations), Math.max(...durations))
})
const showLowRaidCount = computed(() => {
  const first = discovery.value
  if (hasSingleOutcome.value && first) return !first.isMastered && first.outcomeRaids < verifiedSameRewardMinRaids

  const minRaids = Math.min(16, 8 + 2 * (props.outcomes.length - 2))
  return props.outcomes.some(({ chance: { raids, total } }) => {
    if (total < minRaids) return true

    // Интервал Уилсона может быть несимметричен относительно наблюдаемой доли.
    const chance = raids / total
    const correction = chanceConfidenceZ ** 2
    const adjustedTotal = total + correction
    const center = (raids + correction / 2) / adjustedTotal
    const halfWidth = chanceConfidenceZ * Math.sqrt(raids * (1 - chance) + correction / 4) / adjustedTotal
    return Math.abs(center - chance) + halfWidth > maxChanceError
  })
})
const lowRaidCountTooltip = computed(() => ({
  text: hasSingleOutcome.value
    ? 'Мало походов. У рецепта могут быть и другие результаты.'
    : 'Мало походов, в вероятностях возможна погрешность.',
  class: 'raccoon-recipes-tooltip low-raid-count-tooltip',
  placement: ['top-float', 'bottom-float'],
} satisfies TextTooltipValue))
const rows = computed(() => props.outcomes.map(({ rewards, chance, chanceChange, baseDuration }) => {
  const change = showComparison.value ? chanceChange : undefined
  const count = (change?.after ?? chance).raids

  return {
    key: JSON.stringify(rewards),
    rewards,
    chance: formatOutcomeChance(chance),
    comparison: change ? formatChanceComparison(change) : undefined,
    duration: formatRaidDuration(baseDuration),
    count: count.toLocaleString('ru-RU'),
  }
}))
</script>

<style lang="scss">
@use '../../theme';

@mixin modal-padding($inset) {
  $scrollbar-inset: 6px;

  >header {
    padding-inline: $inset;
  }

  >main.nice-scrollbar {
    margin-inline-end: $scrollbar-inset;
    padding: 8px ($inset - $scrollbar-inset) $inset $inset;
  }
}

.recipe-details-modal.modal-window {
  @include theme.palette;

  --accent-color: #efbf91;
  --accent-color-hover: var(--raccoon-text);

  >.modal {
    width: 700px;
    height: auto;
    border-color: #805137;
    background:
      linear-gradient(180deg, #2c21198c, #1f1211),
      #1f1211 url('../../background/raid.webp') 30% center / cover no-repeat;
    color: var(--raccoon-text);

    header {
      flex: none;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto auto;
      align-items: center;
      gap: 8px;
      padding-block: 20px 12px;

      .title-line,
      .title-line .controls,
      .content-line {
        display: contents;
      }

      .title-line h1 {
        grid-area: 1 / 1;
        padding: 0;
        font-size: 36px;
        line-height: 1.1;
        text-box: trim-start cap text;
        text-wrap: balance;
      }

      .copy-link {
        grid-area: 1 / 2;
        justify-self: end;
      }

      .recipe-badges {
        grid-area: 2 / 1 / auto / -1;
        justify-self: start;
        display: flex;
        flex-wrap: wrap;
        align-items: stretch;
        gap: 6px;
      }

      .ingredients {
        grid-column: 1 / -1;
        margin-block-start: 4px;
      }

      .close-button {
        grid-area: 1 / 3;
        justify-self: end;
        background: transparent;
        color: var(--raccoon-text-muted);

        .icon {
          width: 20px;
          height: 20px;
        }

        &:hover {
          background: #e9b38d1a;
          color: var(--raccoon-text);
        }
      }

      @media (max-width: 560px) {
        .title-line h1 {
          grid-column: 1 / 3;
          font-size: 26px;
        }

        .recipe-badges {
          grid-column: 1;
        }

        .copy-link {
          grid-area: 2 / 2 / auto / -1;
          padding: 4px 0;
          font-size: 12px;
        }
      }

      @media (max-width: 380px) {
        &:has(.recipe-badges > .opening-limit) {
          .recipe-badges {
            grid-column: 1 / -1;
          }

          .copy-link {
            grid-row: 3;
          }
        }
      }

      @media (max-height: 420px) {
        row-gap: 4px;
        padding-block: 10px 6px;
      }
    }

    >main.nice-scrollbar {
      flex: 0 1 auto;
      margin: 0;
      overflow-y: auto;
      scrollbar-gutter: auto;

      @supports not selector(::-webkit-scrollbar) {
        scrollbar-width: thin;
        scrollbar-color: rgb(255 255 255 / 5%) transparent;
      }

      &:focus {
        outline: none;
      }
    }

    @include modal-padding(32px);

    @media (max-width: 700px) {
      width: 100%;
      max-height: calc(100dvh - 16px);
      @include modal-padding(24px);
    }

    @media (max-width: 480px) {
      @include modal-padding(18px);
    }
  }
}
</style>

<style scoped lang="scss">
$details-divider: #e9b38d22;

:global(.low-raid-count-tooltip) {
  max-width: min(280px, calc(100vw - 24px));
}

.state {
  margin: 22px 0 30px;
  color: var(--raccoon-text-muted);
  text-align: center;
}

.ingredients {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr);
  gap: 6px 8px;

  @media (max-width: 480px) {
    column-gap: 4px;
  }

  .ingredient-plus {
    grid-row: 1;
    align-self: center;
    width: 20px;
    height: 20px;
    color: var(--raccoon-text-muted);
  }

  .ingredient {
    grid-row: 1 / 3;
    display: grid;
    grid-template-rows: subgrid;
    justify-items: center;
    text-align: center;

    .picture {
      --resource-quantity-font-size: 28px;
      --resource-quantity-margin-bottom: 0px;

      width: 100%;
      aspect-ratio: 4 / 3;
      height: auto;
      font-weight: bold;

      @media (max-width: 480px) {
        --resource-quantity-font-size: 22px;
      }

      @media (max-height: 520px) {
        max-width: 132px;
      }

      @media (max-height: 360px) {
        max-width: 108px;
      }
    }

    .name {
      font-size: 15px;
      line-height: 1.15;
      text-wrap: balance;
      overflow-wrap: anywhere;
    }
  }
}

.recipe-details {
  display: grid;
  gap: 24px;
  font-size: 13px;
  line-height: 1.4;

  h2 {
    margin: 0;
    font-weight: 600;
    font-size: 14px;
  }

  .single-result {
    display: grid;
    gap: 8px;
    padding-block-start: 18px;
    border-block-start: 1px solid $details-divider;
  }

  .results {
    --recipe-reward-icon-width: 32px;
    --recipe-reward-icon-height: 24px;

    @media (max-width: 480px) {
      --recipe-reward-icon-width: 52px;
      --recipe-reward-icon-height: 39px;
    }
  }

  .results-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;

    .low-raid-count {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: #fa913d;
      font-weight: 600;
      white-space: nowrap;
      cursor: help;

      img {
        width: 22px;
        height: auto;
        user-select: none;
        pointer-events: none;
        scale: 1.2;
      }
    }
  }

  .results-controls {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-inline-start: auto;
  }

  .delta-toggle {
    display: grid;
    width: 30px;
    height: 30px;
    padding: 2px;
    border: 1px solid #8254387a;
    border-radius: 7px;
    background: #1b1411a6;
    color: var(--raccoon-text-muted);
    cursor: pointer;

    .delta-icon {
      display: grid;
      place-items: center;
      border-radius: 5px;
    }

    &:is(.active, :hover) {
      color: var(--raccoon-text);
    }

    &:not(.active):hover .delta-icon {
      background: #e9b38d1a;
    }

    &.active .delta-icon {
      background: var(--raccoon-accent);
    }
  }

  .results-view {
    --option-buttons-gap: 2px;
    --option-buttons-wrap: nowrap;
    --option-button-height: 24px;
    --option-button-padding: 0 7px;
    --option-button-font-size: 12px;

    padding: 2px;
    border: 1px solid #8254387a;
    border-radius: 7px;
    background: #1b1411a6;

    :deep(.option) {
      background: transparent;
      color: var(--raccoon-text-muted);

      &.active {
        background: var(--raccoon-accent);
        color: var(--raccoon-text);
      }
    }
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 8px;

    tr+tr {
      border-top: 1px solid $details-divider;
    }

    td {
      padding: 5px 0 5px 12px;
      font-variant-numeric: tabular-nums;
      text-align: end;
      white-space: nowrap;
    }

    .outcome-rewards {
      width: 100%;
      padding-inline-start: 0;
      text-align: start;
      white-space: normal;
    }

    .chance {
      padding-inline: 0 8px;
      color: var(--raccoon-accent-text);
      font-size: 14px;
      font-weight: 700;
      line-height: 1.15;
    }

    .duration {
      color: var(--raccoon-text-muted);
    }

    .outcome-stats {
      display: none;
    }

    &.comparison {
      --recipe-comparison-padding-block: 5px;
      --recipe-comparison-start-padding: 0;

      @media (max-width: 480px) {
        --recipe-reward-icon-width: 28px;
        --recipe-reward-icon-height: 21px;

        font-size: 12px;
      }
    }

    @media (max-width: 480px) {
      .duration,
      .outcome-count {
        display: none;
      }

      .outcome-stats {
        grid-column: 1 / -1;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 2px 10px;
        color: var(--raccoon-text-muted);
        font-size: 11px;
        line-height: 1.2;
        white-space: nowrap;

        b {
          color: var(--raccoon-accent-text);
        }

        .raid-count svg {
          width: 10px;
          height: 10px;
        }
      }

      &:not(.comparison) {
        display: block;

        tbody,
        tr {
          display: block;
        }

        td {
          display: none;
        }

        td.outcome-rewards {
          display: block;
          padding: 6px 0;
        }
      }
    }
  }

  .raid-count {
    display: inline-flex;
    align-items: center;
    gap: 4px;

    svg {
      flex: none;
      width: 12px;
      height: 12px;
    }
  }

  .metadata {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
    gap: 12px 16px;
    margin: 0;
    padding-block-start: 16px;
    border-top: 1px solid $details-divider;

    >div {
      display: grid;
      align-content: start;
      gap: 4px;
    }

    dt {
      color: #ceb8a7;
      font-size: 12px;
    }

    dd {
      margin: 0;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      overflow-wrap: anywhere;
    }

    a {
      color: var(--accent-color);
      text-underline-offset: 2px;
    }
  }
}
</style>
