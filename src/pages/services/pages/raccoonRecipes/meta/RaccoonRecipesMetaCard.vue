<template>
  <MetaCard class="raccoon-card" label="Мир танков" footer="Новогодние походы">
    <template #background>
      <MetaCardBackground class="scene" palette="copper">
        <img :src="background" class="backdrop" alt="">
        <img :src="raccoon" class="raccoon" alt="Енот Матрас">
      </MetaCardBackground>
    </template>

    <template #content>
      <div class="overview">
        <h2>Рецепты<br>Енота Матраса</h2>
        <p>Ингредиенты и награды за походы</p>

        <div class="demo">
          <template v-for="({ icon, name, amount }, index) in demoIngredients" :key="name">
            <span v-if="index > 0">+</span>
            <div class="ingredient">
              <img :src="icon" :alt="name">
              <span class="amount mt-font">{{ amount }}</span>
            </div>
          </template>
          <span class="equal">=</span>
          <img :src="container" alt="Новогодний контейнер">
        </div>
      </div>
    </template>
  </MetaCard>
</template>

<script setup lang="ts">
import MetaCard from '@/shared/ui/meta/components/MetaCard.vue'
import MetaCardBackground from '@/shared/ui/meta/components/MetaCardBackground.vue'
import background from '../components/background/raid.webp'
import credits from '../components/gameResource/ingredients/credits.png'
import bonds from '../components/gameResource/ingredients/crystal.png'
import freeXP from '../components/gameResource/ingredients/freeXP.png'
import container from '../components/gameResource/rewards/ny_2027_big.png'
import raccoon from '../raccoon/raid.webp'

const demoIngredients = [
  { icon: credits, name: 'Серебро', amount: '10 000' },
  { icon: freeXP, name: 'Свободный опыт', amount: '1 500' },
  { icon: bonds, name: 'Боны', amount: '25' },
]
</script>

<style scoped lang="scss">
.raccoon-card {
  --meta-card-padding: 42px 60px 32px;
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
    color: #fff0db;
    font-size: 76px;
    line-height: 1.02;
    letter-spacing: -0.035em;
  }

  p {
    margin: 16px 0 0;
    color: var(--meta-card-muted);
    font-size: 26px;
    line-height: 1.25;
  }

  .demo {
    --recipe-icon-height: 96px;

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
      url('../components/recipeCard/recipe-pattern.png') center top / 100% auto no-repeat,
      linear-gradient(180deg, #39251de8, #241a16f5);
    color: #cdb5a3;
    font-size: 36px;
    font-weight: 700;

    >span {
      display: grid;
      height: var(--recipe-icon-height);
      place-items: center;
    }

    img {
      display: block;
      width: 100%;
      height: var(--recipe-icon-height);
      object-fit: contain;
    }

    .equal {
      margin-right: 18px;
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
        color: #fff0db;
        font-size: 26px;
        line-height: 1.1;
        text-shadow: 0 0px 5px #140b07;
      }
    }
  }
}
</style>
