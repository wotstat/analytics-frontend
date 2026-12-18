<template>
  <article>
    <div v-if="!ingredientsOnly" class="line status">
      <RouterLink v-if="item.known" :to="recipeLocation(item.known.recipeId)">
        Походов {{ item.known.raids }}
        <template v-if="duration"> · {{ duration }}</template>
      </RouterLink>
      <span v-else>Нет в базе</span>
      <span v-if="item.example" class="green">Есть похожий рецепт</span>
      <span v-else-if="item.known">Ещё не выпадала</span>
      <span v-else>Прогноз</span>
    </div>
    <Ingredients :items="item.ingredients" />
    <div v-if="item.example" class="results">
      <div class="line">
        <span>В похожем освоенном рецепте</span>
        <span v-if="duration" class="duration">{{ duration }}</span>
      </div>
      <RouterLink class="example" :to="recipeLocation(item.example.recipeId)">
        <RecipeRewardList :rewards="item.example.outcomes[0][0]" hide-single-amount />
        <span>↗</span>
      </RouterLink>
    </div>
    <div v-else-if="!ingredientsOnly" class="results">
      <div class="line">
        <span>Прогноз по ингредиентам</span>
        <b>≈ {{ formatChancePercent(chance * 100) }}</b>
      </div>
      <div v-for="{ reward, chance: probability } in drops"
        :key="reward.join('/')"
        class="line">
        <RecipeRewardList :rewards="[reward]" hide-single-amount />
        <span v-if="drops.length > 1">{{ formatChancePercent(probability * 100) }}</span>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import RecipeRewardList from '../../recipes/utils/RecipeRewardList.vue'
import { formatChancePercent } from '../../recipes/utils/recipeFormatting'
import { useRecipeLocation } from '../../utils/recipeUrl'
import Ingredients from '../utils/Ingredients.vue'
import { predictedDrops, type Candidate } from './search'
import { recipeDuration } from '../utils/catalog'

const props = defineProps<{ item: Candidate, ingredientsOnly?: boolean }>()
const recipeLocation = useRecipeLocation()
const duration = computed(() => {
  const recipe = props.item.known ?? props.item.example
  return recipe && recipeDuration(recipe)
})
const drops = computed(() => predictedDrops(props.item))
const chance = computed(() => drops.value.reduce((sum, drop) => sum + drop.chance, 0))
</script>

<style scoped lang="scss">
.ingredients:only-child { margin-block: 0; }

.status {
  font-size: 13px;
  color: var(--raccoon-text-muted);
  .green { color: var(--raccoon-mastered); }
}

a {
  color: var(--raccoon-accent-text);
  &:hover { text-decoration: underline; }
}

.duration { white-space: nowrap; }

.results {
  --recipe-reward-icon-width: 32px;
  --recipe-reward-icon-height: 28px;
  padding-top: 10px;
  border-top: 1px solid #e9b38d29;
  color: var(--raccoon-text-muted);
  font-size: 13px;
  display: grid;
  gap: 5px;

  b {
    color: #ffce8b;
    white-space: nowrap;
    font-size: 15px;
  }

  .reward-list {
    color: var(--raccoon-text);
    font-size: 14px;
  }

  .example {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 5px;
  }
}
</style>
