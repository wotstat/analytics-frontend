<template>
  <div class="recommended-recipes">
    <section v-for="section in sections" :key="section.title">
      <h3>{{ section.title }}</h3>
      <RecipeCardGrid
        :cards="section.cards"
        :grouped
        :outcomes-by-id
        :three-columns />
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { RaidRecipe } from '../utils/recipesQuery'
import { recommendationSection, type RecommendationSection } from './modes/recommendedRecipes'
import RecipeCardGrid from './RecipeCardGrid.vue'
import type { RecipeListCard } from './useRecipeCards'

const props = defineProps<{
  cards: readonly RecipeListCard[]
  grouped: boolean
  outcomesById: ReadonlyMap<string, readonly RaidRecipe[]>
}>()

const sectionTitles = {
  vehicles: 'Техника',
  fragments: 'Фрагменты',
  equipment: 'Оборудование',
  crewAndCustomization: 'Экипаж и кастомизация',
  other: 'Прочее',
} satisfies Record<RecommendationSection, string>
const sectionOrder = Object.keys(sectionTitles) as RecommendationSection[]

const sections = computed(() => {
  const cardsBySection: Record<RecommendationSection, RecipeListCard[]> = {
    vehicles: [],
    fragments: [],
    equipment: [],
    crewAndCustomization: [],
    other: [],
  }

  for (const card of props.cards) {
    if ('animation' in card) {
      cardsBySection.equipment.push(card)
      continue
    }

    const outcomes = props.grouped ? props.outcomesById.get(card.recipe.recipeId) ?? card.outcomes : card.outcomes
    const outcomeSections = outcomes.map(recommendationSection)
    const section = sectionOrder.find(section => outcomeSections.includes(section)) ?? 'other'
    cardsBySection[section].push(card)
  }

  return sectionOrder.flatMap(section => {
    const cards = cardsBySection[section]
    return cards.length ? [{ title: sectionTitles[section], cards }] : []
  })
})

const threeColumns = computed(() => sections.value.some(section => section.cards.length >= 3))
</script>

<style scoped lang="scss">
.recommended-recipes {
  display: grid;
  gap: 26px;

  h3 {
    margin: 0 0 10px;
    color: var(--raccoon-text);
    font-size: 16px;
  }
}
</style>
