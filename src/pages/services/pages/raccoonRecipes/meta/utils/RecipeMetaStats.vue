<template>
  <div class="recipe-stats">
    <strong class="duration mt-font">{{ recipe.duration }}</strong>
    <RaidCountBadge :count="recipe.raids" class="badge" />
    <RecipeMasteredBadge v-if="recipe.isMastered" class="badge" />
  </div>
</template>

<script setup lang="ts">
import RaidCountBadge from '../../recipes/raidCountBadge/RaidCountBadge.vue'
import RecipeMasteredBadge from '../../recipes/utils/RecipeMasteredBadge.vue'
import type { RecipeMetaData } from './recipeMetaData'

defineProps<{ recipe: RecipeMetaData }>()
</script>

<style scoped lang="scss">
.recipe-stats {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;

  .duration {
    color: var(--raccoon-text);
    font-size: 26px;
    line-height: 1.2;
  }

  .badge {
    gap: 7px;
    padding: 4px 10px;
    border-radius: 7px;
    font-size: 19px;
    line-height: 1.4;

    :deep(svg) {
      width: 16px;
      height: 16px;
    }
  }
}
</style>
