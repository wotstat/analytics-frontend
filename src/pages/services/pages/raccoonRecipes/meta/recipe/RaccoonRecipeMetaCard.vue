<template>
  <RaccoonRecipeLootMetaCard v-if="recipe && recipe.outcomes.length > 1"
    :recipe
    :context />
  <RaccoonRecipesMetaCard v-else :recipe :research :context />
</template>

<script setup lang="ts">
import type { RenderContext } from '@/meta/utils'
import RaccoonRecipesMetaCard from '../RaccoonRecipesMetaCard.vue'
import type { RecipeMetaData } from '../utils/recipeMetaData'
import RaccoonRecipeLootMetaCard from './RaccoonRecipeLootMetaCard.vue'

defineProps<{
  recipe: RecipeMetaData | null
  research?: 'series' | 'search' | null
  context?: RenderContext
}>()
</script>
