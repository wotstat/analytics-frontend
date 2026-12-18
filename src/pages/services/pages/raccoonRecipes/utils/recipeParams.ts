import { computed } from 'vue'
import { booleanParam, oneOfParam, setParam } from '@/shared/uiKit/queryStorage/params'
import { stringSerializer } from '@/shared/uiKit/queryStorage/serializers/stringSerializer'
import { defineParams, useQueryStorage } from '@/shared/uiKit/queryStorage/useQueryStorage'
import type { IngredientSlots } from '../filters/matchIngredients'
import { recipeModes } from '../recipes/modes/recipeModes'
import { recipeSortOptions } from '../recipes/sort/sortRecipes'
import { recipeModeQueryKey, recipeRegionParam } from './recipeUrl'

function selectionParam(name: string) {
  return setParam(stringSerializer, [], {
    key: `raccoonRecipes.${name}`,
    validate: value => /^\w[\w.!~*'()%,-]*$/.test(value),
  })
}

const ingredientParams = defineParams({
  ingredient1: selectionParam('ingredient1'),
  ingredient2: selectionParam('ingredient2'),
  ingredient3: selectionParam('ingredient3'),
})

export function useIngredientSlots() {
  const { params, patch } = useQueryStorage(ingredientParams, { history: 'push' })
  return computed({
    get: (): IngredientSlots => [params.ingredient1.value, params.ingredient2.value, params.ingredient3.value],
    set: ([ingredient1, ingredient2, ingredient3]) => { patch({ ingredient1, ingredient2, ingredient3 }) },
  })
}

export const recipeParams = defineParams({
  region: recipeRegionParam,
  rewards: selectionParam('rewards'),
  mode: oneOfParam(recipeModes, 'verified', { label: recipeModeQueryKey, key: 'raccoonRecipes.mode' }),
  groupSimilar: booleanParam(true, { label: 'group-similar', key: 'raccoonRecipes.groupSimilar' }),
  sort: oneOfParam(recipeSortOptions.map(option => option.value), 'profitability', { key: 'raccoonRecipes.sort' }),
})
