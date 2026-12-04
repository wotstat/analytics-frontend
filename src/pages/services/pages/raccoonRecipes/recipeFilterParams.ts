import { queryRegions } from '@/shared/game/domain/region/regions'
import { booleanParam, oneOfParam, setParam } from '@/shared/uiKit/queryStorage/params'
import { stringSerializer } from '@/shared/uiKit/queryStorage/serializers/stringSerializer'
import { defineParams } from '@/shared/uiKit/queryStorage/useQueryStorage'

export const recipeModes = ['recommended', 'mastered', 'verified', 'all'] as const

export const recipeSortOptions = [
  { value: 'newest', label: 'Сначала новые' },
  { value: 'popular', label: 'Сначала популярные' },
  { value: 'longest', label: 'Самые долгие' },
  { value: 'value', label: 'По ценности' },
  { value: 'profitability', label: 'Сначала выгодные' },
  { value: 'probability', label: 'Сначала вероятные' },
] as const

function selectionParam(name: string) {
  return setParam(stringSerializer, [], {
    key: `raccoonRecipes.${name}`,
    validate: value => /^\w[\w.!~*'()%,-]*$/.test(value),
  })
}

export const recipeFilterParams = defineParams({
  region: oneOfParam(queryRegions, 'RU', { key: 'raccoonRecipes.region' }),
  ingredient1: selectionParam('ingredient1'),
  ingredient2: selectionParam('ingredient2'),
  ingredient3: selectionParam('ingredient3'),
  rewards: selectionParam('rewards'),
  mode: oneOfParam(recipeModes, 'verified', { label: 'recipe-mode', key: 'raccoonRecipes.mode' }),
  groupSimilar: booleanParam(false, { label: 'group-similar', key: 'raccoonRecipes.groupSimilar' }),
  sort: oneOfParam(recipeSortOptions.map(option => option.value), 'profitability', { key: 'raccoonRecipes.sort' }),
})
