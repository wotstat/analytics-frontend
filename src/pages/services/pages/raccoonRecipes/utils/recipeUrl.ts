import { queryRegions } from '@/shared/game/domain/region/regions'
import { oneOfParam } from '@/shared/uiKit/queryStorage/params'

export const recipeQueryKey = 'recipe'
export const recipeRegionParam = oneOfParam(queryRegions, 'RU', { key: 'raccoonRecipes.region' })

export function readRecipeId(query: unknown, hash: string): string | undefined {
  if (typeof query === 'string' && /^[a-f0-9]{16}$/.test(query)) return query
  return /^#r-([a-f0-9]{16})$/.exec(hash)?.[1]
}
