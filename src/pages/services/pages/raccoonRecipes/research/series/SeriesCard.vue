<template>
  <article>
    <div class="overview">
      <div class="combination">
        <Ingredients
          :items="[group.a, group.b, current.part]"
          highlight-last
          show-single />
        <div v-if="group.missing && alternatives.length" class="alternatives">
          <span>или</span>
          <button v-for="{ part } in alternatives"
            :key="part.id"
            type="button"
            @click="selected = part.id">
            <GameResource
              :tag="part.tag"
              :kind="part.resource[0]"
              :variant="part.resource[5]"
              :quantity-label="part.quantity"
              center-picture
              show-name-tooltip />
          </button>
        </div>
      </div>

      <div class="progress">
        <div class="line">
          <h3>{{ group.title }}</h3>
          <b class="fraction">{{ group.items.length - group.missing }} / {{ group.items.length }}</b>
        </div>
        <div class="track">
          <button v-for="item in group.items"
            :key="item.part.id"
            type="button"
            v-tooltip:seriesOption="{ text: segmentLabel(item), class: 'raccoon-recipes-tooltip' }"
            :class="{ known: item.recipe, mastered: item.recipe?.mastered, active: current === item }"
            :disabled="!item.matches"
            @click="selected = item.part.id">
            <span />
          </button>
        </div>
        <div class="line status">
          <span v-if="group.missing">Осталось проверить {{ group.missing }}</span>
          <span v-else>Серия закрыта</span>
          <span v-if="group.mastered" class="green">Освоено {{ group.mastered }}</span>
        </div>
      </div>

      <div class="preview">
        <template v-if="previewRewards.length">
          <span v-if="!current.recipe">Уже нашли</span>
          <span v-else-if="current.recipe.mastered" class="green">Освоено</span>
          <span v-else>Выпадало</span>
          <RecipeRewardList
            :rewards="previewRewards.slice(0, 1)"
            icons-only
            hide-single-amount />
          <span v-if="previewRewards.length > 1">+{{ previewRewards.length - 1 }}</span>
        </template>
        <span v-else>Походов {{ raids.toLocaleString('ru-RU') }}</span>
      </div>
      <div class="actions">
        <span v-if="duration"
          class="duration"
          v-tooltip:seriesDuration="{ text: durationHint, class: 'raccoon-recipes-tooltip' }">
          <DurationIcon />{{ duration }}
        </span>
        <button type="button" class="toggle" @click="expanded = !expanded">
          Все варианты
          <DropdownArrow :expanded />
        </button>
      </div>
    </div>

    <Transition name="expand">
      <div v-if="expanded" class="details-panel">
        <SeriesVariants :group :current @select="selected = $event" />
      </div>
    </Transition>
  </article>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import DurationIcon from '@/shared/game/components/efficiencyIcon/assets/duration.svg'
import DropdownArrow from '@/shared/uiKit/dropdown/DropdownArrow.vue'
import RecipeRewardList from '../../recipes/utils/RecipeRewardList.vue'
import GameResource from '../../resources/GameResource.vue'
import Ingredients from '../utils/Ingredients.vue'
import SeriesVariants from './SeriesVariants.vue'
import { randomRank, recipeDuration, type Part } from '../utils/catalog'
import type { Series } from './series'

const props = defineProps<{ group: Series, seed: number, ordinaryDuration: string }>()
const expanded = ref(false)
const selected = ref<number>()
const raids = computed(() => props.group.items.reduce((sum, { recipe }) => sum + (recipe?.raids ?? 0), 0))

function optionRank(part: Part) {
  return randomRank(props.seed ^ props.group.id, part.id, 1 / Math.sqrt(1 + part.cost / 100000))
}

const options = computed(() => props.group.items
  .filter(item => item.matches && (!item.recipe || !props.group.missing))
  .sort((a, b) => optionRank(a.part) - optionRank(b.part)))
const current = computed(() => {
  const match = props.group.items.find(item => item.matches && item.part.id === selected.value)
  return match ?? options.value[0]
})
const alternatives = computed(() => options.value.filter(item => item !== current.value).slice(0, 2))

const duration = computed(() => {
  if (current.value.recipe) return recipeDuration(current.value.recipe)
  if (!props.ordinaryDuration) return ''
  return `Обычно ${props.ordinaryDuration}`
})
const durationHint = computed(() => {
  if (current.value.recipe) return 'Базовое время похода по известным результатам этого рецепта'
  return 'Рецепт ещё не проверяли. Указано время обычных походов за сезон. Если рецепт окажется освоенным, поход может занять больше времени.'
})
const previewRewards = computed(() => {
  if (current.value.recipe) return current.value.recipe.outcomes[0][0]
  return props.group.items.flatMap(({ recipe }) => recipe?.mastered ? recipe.outcomes[0][0] : [])
})

function segmentLabel({ part, recipe, matches }: Series['items'][number]) {
  const status = (() => {
    if (!recipe) return 'Не проверено'
    return recipe.mastered ? 'Освоено' : 'Проверено'
  })()
  return `${part.label} ${part.quantity} · ${status}${matches ? '' : ' · Вне фильтра'}`
}
</script>

<style scoped lang="scss">
@use '../../utils/theme';

article {
  min-width: 0;
  padding: 12px 14px;
  border: 1px solid #a66c464f;
  border-radius: 12px;
  background: theme.$card-gradient;
}

.overview {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas:
    "progress progress"
    "combination combination"
    "preview actions";
  align-items: center;
  gap: 8px 12px;
}

.combination {
  grid-area: combination;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-width: 0;
}

.ingredients {
  width: min(100%, 300px);
  margin: 0;
}

.alternatives {
  display: none;
  align-items: center;
  gap: 6px;
  color: var(--raccoon-text-muted);
  font-size: 12px;

  button {
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    width: 58px;
    height: 58px;
    padding: 4px;
    border-radius: 8px;
    background: #170f0b52;
    border: 1px solid #b98d6238;
    color: var(--raccoon-text-muted);

    &:hover {
      background: #d78c4321;
      border-color: #eaab6399;
    }
  }

  :deep(.quantity) { font-size: 12px; }
  :deep(.resource) { cursor: pointer; }
}

.progress {
  grid-area: progress;
  min-width: 0;
}

h3 {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.track {
  display: flex;
  margin: 2px -1.5px -2px;

  button {
    display: grid;
    align-items: center;
    flex: 1;
    min-width: 0;
    height: 24px;
    padding: 0 1.5px;

    &:disabled { opacity: 0.45; cursor: default; }
    &:enabled:hover span { filter: brightness(1.35); }
    &.known span { background: #bb855c; }
    &.mastered span { background: #9acd8b; }
  }

  span {
    position: relative;
    height: 6px;
    border-radius: 3px;
    background: #59473e;
  }

  .active span {
    height: 8px;

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: #ffe0ad;
      opacity: 0;

      @media (prefers-reduced-motion: no-preference) {
        animation: pulse 3s ease-in-out infinite;
      }
    }
  }
}

@keyframes pulse {
  50% { opacity: 0.2; }
}

.actions {
  grid-area: actions;
  justify-self: end;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.duration {
  display: inline-flex;
  align-items: center;
  min-width: 120px;
  color: var(--raccoon-text-muted);
  font-size: 13px;
  white-space: nowrap;

  svg {
    width: 26px;
    height: 26px;
    margin: -4px -1px -4px -5px;
  }
}

.fraction {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.green { color: var(--raccoon-mastered); }

.status,
.preview {
  font-size: 13px;
  color: var(--raccoon-text-muted);
}

.preview {
  grid-area: preview;
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 6px;
  --recipe-reward-icon-width: 34px;
  --recipe-reward-icon-height: 28px;
  --recipe-reward-icon-gap: 2px;
}

.toggle {
  white-space: nowrap;
  display: flex;
  gap: 6px;
  align-items: center;
  min-height: 30px;
  font-size: 14px;
  color: var(--raccoon-accent-text);
  &:hover { color: white; }
}

.details-panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: 1fr;
}

@media (prefers-reduced-motion: no-preference) {
  .expand-enter-active,
  .expand-leave-active {
    transition: grid-template-rows 200ms ease, opacity 160ms ease;
  }

  .expand-enter-from,
  .expand-leave-to {
    grid-template-rows: 0fr;
    opacity: 0;
  }
}

@container series (width < 480px) or (width >= 860px) {
  .preview {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 2px 6px;

    > span:first-child { grid-column: 1 / -1; }
  }
}

@container series (width < 600px) {
  article { padding-block: 10px 6px; }
  .overview { row-gap: 6px; }

  .progress .status { display: none; }
  .track { margin-block: -3px -7px; }
}

@container series (480px <= width < 860px) {
  .actions { flex-direction: row; align-items: center; gap: 16px; }
}

@container series (480px <= width < 600px) {
  .alternatives { display: flex; }
}

@container series (width >= 600px) {
  article { padding-inline: 18px; }

  .overview {
    grid-template-columns: 1fr 1fr;
    grid-template-areas:
      "combination progress"
      "preview actions";
    column-gap: 22px;
  }
}

@container series (width >= 860px) {
  .overview {
    grid-template-areas: "combination progress preview actions";
    grid-template-columns: 270px minmax(0, 1fr) 145px auto;
    gap: 22px;
  }

  .preview {
    padding-left: 18px;
    border-left: 1px solid #e9b38d29;
  }
}

@container series (width >= 1060px) {
  .overview {
    grid-template-columns: 430px minmax(0, 1fr) 160px auto;
    gap: 22px;
  }

  .combination { justify-content: flex-start; }
  .ingredients { flex: 0 0 270px; }
  .alternatives { display: flex; }
}
</style>
