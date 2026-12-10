<template>
  <div class="raccoon-recipes-filters">
    <section class="info warning">
      <p>Есть два вида рецептов:</p>
      <ul>
        <li><b>Гарантированные</b> - всегда дают один и тот же результат</li>
        <li><b>Случайные</b> - могут давать разные результаты из списка с определённым шансом</li>
      </ul>
      <i><a href="/install?preset=analytics" target="_blank" rel="noopener noreferrer">Установите мод </a> что бы
        делиться своими рецептами с сайтом</i>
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
      <RecipeFilterSlots
        v-model:ingredients="ingredients"
        v-model:rewards="rewards"
        :ingredient-options
        :reward-options
        :empty-rewards-label
        @slot-click="filterTip?.accept()" />
    </section>
    <RaccoonMascot class="raccoon" />
  </div>
</template>

<script setup lang="ts">
import { onActivated, onDeactivated, useTemplateRef } from 'vue'
import TipBubbleText from '@/shared/ui/tipBubble/TipBubbleText.vue'
import RecipeFilterSlots from './RecipeFilterSlots.vue'
import RaccoonMascot from './mascot/RaccoonMascot.vue'
import type { IngredientSlots } from './matchIngredients'
import type { RecipeFilterOptions } from './recipeFilterOptions'

defineProps<{
  ingredientOptions: RecipeFilterOptions
  rewardOptions: RecipeFilterOptions
  emptyRewardsLabel: string
}>()

const ingredients = defineModel<IngredientSlots>('ingredients', { required: true })
const rewards = defineModel<Set<string>>('rewards', { required: true })
const filterTip = useTemplateRef('filterTip')

onActivated(() => filterTip.value?.display())
onDeactivated(() => filterTip.value?.hide())
</script>

<style scoped lang="scss">
@use '../layout';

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

    @media (width > layout.$sidebar-layout) {
      scale: 1.2;
    }
  }

  .info {
    grid-column: 1;
    color: var(--raccoon-text-secondary);
    font-size: 16px;

    ul {
      margin: 10px;
      padding-left: 25px;
    }

    a {
      color: var(--raccoon-accent-text);
      text-decoration: underline;
    }
  }

  .filters {
    grid-column: 1;

    .heading {
      --tip-background-color: var(--raccoon-border);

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

  @media (min-width: layout.$two-column-layout) {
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
</style>
