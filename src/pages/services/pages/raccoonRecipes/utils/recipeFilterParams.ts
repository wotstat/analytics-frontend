import { oneOfParam, setParam } from '@/shared/uiKit/queryStorage/params'
import { stringSerializer } from '@/shared/uiKit/queryStorage/serializers/stringSerializer'
import { defineParams } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { ingredientOptions } from '../components/gameResource/resourceCatalog'

export const ingredientMatchModes = ['any', 'all', 'only'] as const

export const recipeSortOptions = [
  { value: 'newest', label: 'Сначала новые' },
  { value: 'value', label: 'По ценности' },
  { value: 'duration', label: 'Сначала быстрые' },
] as const

const ingredientIdByKey = new Map(ingredientOptions.map(({ key, id }) => [key, id]))
const ingredientKeyById = new Map(ingredientOptions.map(({ key, id }) => [id, key]))

export const recipeFilterParams = defineParams({
  ingredients: setParam({
    serialize: (key: string) => {
      const id = ingredientIdByKey.get(key)
      if (id === undefined) throw new Error('Unknown ingredient key')
      return id
    },
    deserialize: raw => {
      const key = ingredientKeyById.get(raw)
      if (key !== undefined) return key
      // Старые ссылки хранят ключ ресурса целиком.
      if (ingredientIdByKey.has(raw)) return raw
      throw new Error('Unknown ingredient ID')
    },
  }, [], { key: 'raccoonRecipes.ingredients' }),
  match: oneOfParam(ingredientMatchModes, 'all', { key: 'raccoonRecipes.match' }),
  rewards: setParam(stringSerializer, [], { key: 'raccoonRecipes.rewards' }),
  sort: oneOfParam(recipeSortOptions.map(option => option.value), 'newest', { key: 'raccoonRecipes.sort' }),
})
