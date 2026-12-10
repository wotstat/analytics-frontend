import { booleanParam, oneOfParam, setParam, stringParam } from '@/shared/uiKit/queryStorage/params'
import { stringSerializer } from '@/shared/uiKit/queryStorage/serializers/stringSerializer'
import { defineParams } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { recipeModes } from './recipes/modes/recipeModes'
import { recipeSortOptions } from './recipes/sort/sortRecipes'
import { recipeModeQueryKey, recipeQueryKey, recipeRegionParam } from './utils/recipeUrl'

function selectionParam(name: string) {
  return setParam(stringSerializer, [], {
    key: `raccoonRecipes.${name}`,
    validate: value => /^\w[\w.!~*'()%,-]*$/.test(value),
  })
}

export const recipeParams = defineParams({
  region: recipeRegionParam,
  recipe: stringParam(undefined, { label: recipeQueryKey, key: 'raccoonRecipes.recipe' }),
  ingredient1: selectionParam('ingredient1'),
  ingredient2: selectionParam('ingredient2'),
  ingredient3: selectionParam('ingredient3'),
  rewards: selectionParam('rewards'),
  mode: oneOfParam(recipeModes, 'verified', { label: recipeModeQueryKey, key: 'raccoonRecipes.mode' }),
  groupSimilar: booleanParam(true, { label: 'group-similar', key: 'raccoonRecipes.groupSimilar' }),
  sort: oneOfParam(recipeSortOptions.map(option => option.value), 'profitability', { key: 'raccoonRecipes.sort' }),
})
