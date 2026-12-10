<template>
  <aside v-if="region === decemberRecipeRebalance.region" class="rebalance-notice">
    <div class="notice-heading">
      <img class="notice-icon" src="./utils/raid-warning.png" alt="">
      <strong>Ребаланс рецептов енота</strong>
    </div>
    <p>С 9 декабря 8:15 МСК у популярных рецептов на свободный опыт были существенно снижены шансы. На сайте уже
      отображаются актуальные значения.</p>
    <div class="notice-links">
      <RouterLink :to="changedRecipesLocation">Изменённые рецепты</RouterLink>
      <a
        :href="decemberRecipeRebalance.statementUrl"
        target="_blank"
        rel="noopener noreferrer">Заявление «Мира танков»</a>
    </div>
  </aside>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import type { QueryRegion } from '@/shared/game/domain/region/regions'
import { decemberRecipeRebalance } from '../utils/recipeRebalance'

defineProps<{
  region: QueryRegion
  changedRecipesLocation: RouteLocationRaw
}>()
</script>

<style scoped lang="scss">
.rebalance-notice {
  display: grid;
  gap: 4px;
  padding: 12px 10px;
  border: 1px solid #ff892e55;
  border-radius: 10px;
  background: #39251df0;
  color: var(--raccoon-text-secondary);
  font-size: 14px;

  .notice-heading {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .notice-icon {
    display: block;
    flex: none;
    width: 34px;
    height: auto;
  }

  strong {
    color: #ff892e;
  }

  p {
    margin: 0;
  }

  .notice-links {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
  }

  a {
    color: var(--raccoon-accent-text);
    text-decoration: underline;
    text-underline-offset: 0.14em;

    &:hover {
      color: var(--raccoon-text);
    }
  }
}
</style>
