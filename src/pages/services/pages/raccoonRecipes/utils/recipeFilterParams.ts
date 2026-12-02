import { queryRegions } from '@/shared/game/domain/region/regions'
import { booleanParam, oneOfParam, setParam } from '@/shared/uiKit/queryStorage/params'
import { stringSerializer } from '@/shared/uiKit/queryStorage/serializers/stringSerializer'
import { defineParams } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { baseIngredientOptions } from '../components/gameResource/resourceCatalog'

export const ingredientMatchModes = ['any', 'all', 'only'] as const
export const recipeModes = ['mastered', 'verified', 'all'] as const

export const recipeSortOptions = [
  { value: 'newest', label: 'Сначала новые' },
  { value: 'popular', label: 'Сначала популярные' },
  { value: 'value', label: 'По ценности' },
  { value: 'duration', label: 'Сначала быстрые' },
] as const

const ingredientIdByKey = new Map(baseIngredientOptions.map(({ key, id }) => [key, id]))
const ingredientKeyById = new Map(baseIngredientOptions.map(({ key, id }) => [id, key]))

export const recipeFilterParams = defineParams({
  region: oneOfParam(queryRegions, 'RU', { key: 'raccoonRecipes.region' }),
  ingredients: setParam({
    serialize: (key: string) => ingredientIdByKey.get(key) ?? key,
    deserialize: raw => {
      const key = ingredientKeyById.get(raw)
      if (key !== undefined) return key
      if (raw.split('/').length >= 3 && !ingredientIdByKey.has(raw)) return raw
      throw new Error('Unknown ingredient ID')
    },
  }, [], { key: 'raccoonRecipes.ingredients' }),
  match: oneOfParam(ingredientMatchModes, 'all', { key: 'raccoonRecipes.match' }),
  rewards: setParam(stringSerializer, [], { key: 'raccoonRecipes.rewards' }),
  mode: oneOfParam(recipeModes, undefined, { label: 'recipe-mode', key: 'raccoonRecipes.mode' }),
  onlyMastered: booleanParam(true, { label: 'only-mastered', key: 'raccoonRecipes.onlyMastered' }),
  sort: oneOfParam(recipeSortOptions.map(option => option.value), 'newest', { key: 'raccoonRecipes.sort' }),
})
