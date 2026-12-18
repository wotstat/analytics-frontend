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
@use '../utils/layout';

.raccoon-recipes-filters {
  @include layout.filter-layout;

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
}
</style>
