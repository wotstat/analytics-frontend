import { queryRegions } from '@/shared/game/domain/region/regions'
import { oneOfParam } from '@/shared/uiKit/queryStorage/params'

export const recipeQueryKey = 'recipe'
export const recipeModeQueryKey = 'recipe-mode'
export const recipeRegionParam = oneOfParam(queryRegions, 'RU', { key: 'raccoonRecipes.region' })

export function readRecipeId(query: unknown): string | undefined {
  if (typeof query !== 'string') return undefined
  return /^[a-f0-9]{16}$/.test(query) ? query : undefined
}
