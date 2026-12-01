<template>
  <div class="ingredient-filter" lang="ru">
    <div class="heading">
      <h2>Ингредиенты</h2>
      <button v-if="selected.length > 0"
        type="button"
        class="reset"
        @click="selected = []">
        Сбросить
      </button>
    </div>

    <div class="options">
      <button v-for="ingredient in ingredientOptions"
        :key="ingredient.key"
        type="button"
        class="option"
        :class="{ selected: selected.includes(ingredient.key) }"
        @click="toggleIngredient(ingredient.key)">
        <GameResource
          :tag="ingredient.tag"
          :kind="ingredient.kind"
          :variant="ingredient.variant" />

        <img :src="IngredientCheck" class="checkmark" />

      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import GameResource from '../gameResource/GameResource.vue'
import { ingredientOptions } from '../gameResource/resourceCatalog'

import IngredientCheck from './ingredient-check.png'


const selected = defineModel<string[]>({ required: true })

function toggleIngredient(key: string) {
  selected.value = selected.value.includes(key)
    ? selected.value.filter(ingredient => ingredient !== key)
    : [...selected.value, key]
}
</script>

<style scoped lang="scss">
.ingredient-filter {
  min-width: 0;

  .heading {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 10px;

    h2 {
      margin: 0;
      font-size: 17px;
    }

    .reset {
      padding: 0;
      border: 0;
      background: transparent;
      color: #dec8b6;
      font-size: 12px;

      &:hover {
        text-decoration: underline;
      }
    }
  }

  .options {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(clamp(60px, 8cqw, 96px), 1fr));
    gap: 12px 6px;

    .option {
      position: relative;
      aspect-ratio: 1;
      min-width: 0;
      border: 2px solid transparent;
      border-radius: 15px;
      background-color: #1b1411a6;

      transition: background-color 0.2s ease;

      &::before {
        content: '';
        position: absolute;
        inset: -2px;
        padding: 2px;
        border-radius: inherit;
        background: linear-gradient(160deg, #e9b38db9, #744e3566);
        mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        mask-composite: exclude;
        pointer-events: none;
        transition: opacity 0.2s ease;
      }

      &:hover {
        background-color: #542d1b32;

        &::before {
          // opacity: 1;
        }
      }

      .checkmark {
        position: absolute;
        bottom: -1px;
        left: 50%;
        width: 18px;
        height: 18px;
        transform: translate(-50%, 50%);
        pointer-events: none;
        user-select: none;
        display: none;
        filter: drop-shadow(0 0px 5px #0ca40c) drop-shadow(0 0px 2px #060d06);
      }

      &.selected {

        background-color: #542d1ba6;

        .checkmark {
          display: block;
        }
      }
    }
  }
}
</style>
