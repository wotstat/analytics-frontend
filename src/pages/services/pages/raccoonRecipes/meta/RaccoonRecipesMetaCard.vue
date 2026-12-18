<template>
  <MetaCard
    class="raccoon-card"
    :class="{ 'single-recipe': recipe }"
    label="Мир танков"
    footer="Новогодние походы"
    :context>
    <template #background>
      <MetaCardBackground class="scene" palette="copper">
        <img :src="background" class="backdrop" alt="">
        <img :src="research ? raccoonWithGift : raccoon" class="raccoon" alt="Енот Матрас">
      </MetaCardBackground>
    </template>

    <template #content>
      <div class="overview">
        <h2 v-if="research">Ищем рецепты<br><span>вместе</span></h2>
        <h2 v-else>{{ recipe ? 'Рецепт' : 'Рецепты' }}<br>Енота Матраса</h2>
        <template v-if="recipe">
          <RecipeMetaStats class="stats" :recipe />
          <RecipeMetaCombination
            class="combination"
            :ingredients="recipe.ingredients"
            :rewards="recipe.outcomes[0].rewards" />
        </template>
        <template v-else>
          <p v-if="research === 'series'">Какой ингредиент закроет серию?</p>
          <p v-else-if="research === 'search'">Что Матрас принесёт из похода?</p>
          <p v-else>Ингредиенты и награды за походы</p>
          <div class="demo">
            <template v-for="({ icon, name, amount }, index) in demoIngredients" :key="name">
              <span v-if="index > 0">+</span>
              <span v-if="research === 'series' && index === 2" class="unknown">?</span>
              <div v-else class="ingredient">
                <img :src="icon" :alt="name">
                <span class="amount mt-font">{{ amount }}</span>
              </div>
            </template>
            <span class="equal">=</span>
            <span v-if="research === 'search'" class="unknown">?</span>
            <img v-else :src="container" alt="Новогодний контейнер">
          </div>
        </template>
      </div>
    </template>
  </MetaCard>
</template>

<script setup lang="ts">
import type { RenderContext } from '@/meta/utils'
import MetaCard from '@/shared/ui/meta/components/MetaCard.vue'
import MetaCardBackground from '@/shared/ui/meta/components/MetaCardBackground.vue'
import background from '../background/raid.webp'
import credits from '../resources/ingredients/credits.png'
import bonds from '../resources/ingredients/crystal.png'
import freeXP from '../resources/ingredients/freeXP.png'
import container from '../resources/rewards/ny_2027_big.png'
import raccoon from '../filters/mascot/raid.webp'
import raccoonWithGift from '../filters/mascot/rewards.webp'
import RecipeMetaCombination from './utils/RecipeMetaCombination.vue'
import RecipeMetaStats from './utils/RecipeMetaStats.vue'
import type { RecipeMetaData } from './utils/recipeMetaData'

defineProps<{
  recipe?: RecipeMetaData | null
  research?: 'series' | 'search' | null
  context?: RenderContext
}>()

const demoIngredients = [
  { icon: credits, name: 'Серебро', amount: '10 000' },
  { icon: freeXP, name: 'Свободный опыт', amount: '1 500' },
  { icon: bonds, name: 'Боны', amount: '25' },
]
</script>

<style scoped lang="scss">
@use '../utils/theme';

.raccoon-card {
  @include theme.palette;

  --meta-card-padding: 42px 60px 32px;

  :deep(.heading-brand) {
    color: var(--raccoon-text);
  }
}

.scene {
  background: #211613;

  .backdrop {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &::before {
    background:
      linear-gradient(90deg, #211613 0%, #211613a6 44%, transparent 76%),
      linear-gradient(0deg, #211613 0%, transparent 24%, transparent 80%, #21161399);
  }

  .raccoon {
    position: absolute;
    right: 56px;
    bottom: 40px;
    height: 82%;
    filter: drop-shadow(0 14px 28px #100905bf);
  }
}

.overview {
  h2 {
    margin: 0;
    color: var(--raccoon-text);
    font-size: 76px;
    line-height: 1.02;

    span {
      color: var(--raccoon-accent-text);
    }
  }

  p {
    margin: 16px 0 0;
    color: var(--meta-card-muted);
    font-size: 26px;
    line-height: 1.25;
  }

  .demo {
    $recipe-icon-height: 96px;

    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr) auto) minmax(0, 1fr);
    align-items: start;
    gap: 5px;
    width: 580px;
    margin-top: 30px;
    padding: 5px 20px 20px;
    border: 1px solid #d59a634d;
    border-radius: 16px;
    background:
      url('../recipes/recipeCard/recipe-pattern.png') center top / 100% auto no-repeat,
      theme.$card-gradient;
    color: var(--raccoon-operator);
    font-size: 36px;
    font-weight: 700;

    >span {
      display: grid;
      height: $recipe-icon-height;
      place-items: center;
    }

    img {
      display: block;
      width: 100%;
      height: $recipe-icon-height;
      object-fit: contain;
    }

    .equal {
      margin-right: 18px;
    }

    .unknown {
      color: var(--raccoon-accent-text);
      font-size: 68px;
      text-shadow: 0 0 22px #ffae5366;
    }

    .ingredient {
      display: grid;

      >* {
        grid-area: 1 / 1;
      }

      .amount {
        align-self: end;
        margin-bottom: -2px;
        text-align: center;
        color: var(--raccoon-text);
        font-size: 26px;
        line-height: 1.1;
        text-shadow: 0 0px 5px theme.$text-shadow;
      }
    }
  }
}

.single-recipe {
  .scene .raccoon {
    right: -14px;
    bottom: 44px;
  }

  .overview h2 {
    font-size: 84px;
  }

  .stats {
    margin-top: 16px;
  }

  .combination {
    --recipe-combination-icon-height: 114px;
    --recipe-combination-quantity-size: 28px;

    width: 690px;
    margin-top: 22px;
  }
}
</style>
