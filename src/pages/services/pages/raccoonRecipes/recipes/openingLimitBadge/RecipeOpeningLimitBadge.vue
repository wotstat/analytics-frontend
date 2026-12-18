<template>
  <span v-if="limit !== undefined" class="opening-limit mt-font"
    v-tooltip:recipeOpeningLimit="{
      text: tooltipText,
      class: 'raccoon-recipes-tooltip',
      placement: ['top-float', 'bottom-float'],
    }">
    <InfinityIcon v-if="limit === 'unlimited'" />
    <template v-else>max {{ limit }}</template>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { RaidRecipe } from '../../utils/recipesQuery'
import InfinityIcon from './infinity.svg'
import { getRecipeOpeningLimit } from './recipeOpeningLimits'

const props = defineProps<{ recipe: RaidRecipe }>()

const limit = computed(() => getRecipeOpeningLimit(props.recipe))
const tooltipText = computed(() => limit.value === 'unlimited'
  ? 'Безлимитно'
  : 'Максимальное число открытий рецепта на аккаунт')
</script>

<style scoped lang="scss">
@use '../../utils/theme';

.opening-limit {
  @include theme.raid-badge;

  cursor: help;

  svg {
    width: 16px;
    height: 1.5em;
  }
}
</style>
