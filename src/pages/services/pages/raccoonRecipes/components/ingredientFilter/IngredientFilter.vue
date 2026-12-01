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
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import GameResource from '../gameResource/GameResource.vue'
import { ingredientOptions } from '../gameResource/resourceCatalog'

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
      display: grid;
      grid-template: minmax(0, 1fr) / min(100%, 72px);
      justify-content: center;
      box-sizing: border-box;
      aspect-ratio: 1;
      min-width: 0;
      padding: 4px;
      border: 2px solid #cc8e6833;
      border-radius: 6px;
      background: #1b1411a6;

      &.selected::after {
        content: '';
        position: absolute;
        bottom: -1px;
        left: 50%;
        width: 18px;
        height: 18px;
        background: url('./ingredient-check.png') center / contain no-repeat;
        transform: translate(-50%, 50%);
      }
    }
  }
}
</style>
