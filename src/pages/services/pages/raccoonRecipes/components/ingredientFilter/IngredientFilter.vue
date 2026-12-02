<template>
  <div class="ingredient-filter" lang="ru">
    <div class="heading">
      <h2>Ингредиенты</h2>
      <OptionButtons
        v-model="matchMode"
        :options="ingredientMatchModes"
        :disabled-options="canMatchAll ? undefined : ['all']"
        class="match-modes"
        v-slot="{ option }">
        <span class="mode-label" v-tooltip:ingredientMatchMode="{
          text: matchModeDetails[option].description,
          placement: ['top-float', 'bottom-float'],
        }">{{ matchModeDetails[option].label }}</span>
      </OptionButtons>
    </div>

    <div class="options">
      <button v-for="ingredient in ingredientOptions"
        :key="ingredient.key"
        type="button"
        class="option"
        :class="{ selected: selected.has(ingredient.key) }"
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
import OptionButtons from '@/shared/uiKit/selection/OptionButtons.vue'
import { ingredientMatchModes } from '../../recipeFilterParams'
import GameResource from '../gameResource/GameResource.vue'
import { ingredientOptions } from '../gameResource/resourceCatalog'

import IngredientCheck from './ingredient-check.png'

type IngredientMatchMode = (typeof ingredientMatchModes)[number]

defineProps<{ canMatchAll: boolean }>()
const selected = defineModel<Set<string>>({ required: true })
const matchMode = defineModel<IngredientMatchMode>('matchMode', { required: true })

const matchModeDetails: Record<IngredientMatchMode, { label: string, description: string }> = {
  any: {
    label: 'Любой',
    description: 'В рецепте есть хотя бы один выбранный ингредиент.',
  },
  all: {
    label: 'Все',
    description: 'В рецепте есть каждый выбранный ингредиент. Режим доступен для наборов до трёх ингредиентов.',
  },
  only: {
    label: 'Только выбранные',
    description: 'Все три слота заполнены ингредиентами из выбранного набора. Если в наборе до трёх ингредиентов, в рецепте должен быть каждый из них.',
  },
}

function toggleIngredient(key: string) {
  const selection = new Set(selected.value)
  if (!selection.delete(key)) selection.add(key)
  selected.value = selection
}
</script>

<style scoped lang="scss">
.ingredient-filter {
  min-width: 0;

  .heading {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;

    h2 {
      margin: 0;
      font-size: 17px;
    }

    .match-modes {
      --option-buttons-wrap: nowrap;
      --option-buttons-gap: 2px;
      --option-button-height: 24px;
      --option-button-padding: 0;
      --option-button-font-size: 12px;

      margin-left: auto;
      padding: 2px;
      border-radius: 7px;
      background: #1b1411a6;

      :deep(.option) {
        background: transparent;
        color: #dec8b6;

        &.active {
          background: #70452f;
          color: #fff0db;
        }

        &:disabled {
          opacity: 0.45;
          cursor: default;
        }
      }

      .mode-label {
        display: grid;
        place-items: center;
        align-self: stretch;
        padding: 0 8px;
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
        background: linear-gradient(160deg, #e9b38db9, #5a240b);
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
