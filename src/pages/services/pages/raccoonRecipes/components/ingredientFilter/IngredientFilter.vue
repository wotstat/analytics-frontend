<template>
  <ResourceFilter
    v-model="selected"
    heading="Ингредиенты"
    :groups
    :collapse-after="1"
    show-names
    class="ingredient-filter">
    <OptionButtons
      v-model="matchMode"
      :options="ingredientMatchModes"
      :disabled-options="canMatchAll ? undefined : ['all']"
      class="match-modes"
      v-slot="{ option }">
      <span
        class="mode-label"
        v-tooltip:ingredientMatchMode="{
          text: matchModeDetails[option].description,
          placement: ['top-float', 'bottom-float'],
        }">
        {{ matchModeDetails[option].label }}
      </span>
    </OptionButtons>
  </ResourceFilter>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import OptionButtons from '@/shared/uiKit/selection/OptionButtons.vue'
import { ingredientMatchModes } from '../../utils/recipeFilterParams'
import { groupIngredientOptions, type ResourceFilterOption } from '../gameResource/resourceCatalog'
import ResourceFilter from '../resourceFilter/ResourceFilter.vue'

type IngredientMatchMode = (typeof ingredientMatchModes)[number]

const props = defineProps<{
  canMatchAll: boolean
  options: readonly ResourceFilterOption[]
}>()
const selected = defineModel<Set<string>>({ required: true })
const matchMode = defineModel<IngredientMatchMode>('matchMode', { required: true })
const groups = computed(() => groupIngredientOptions(props.options))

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
</script>

<style scoped lang="scss">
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
</style>
