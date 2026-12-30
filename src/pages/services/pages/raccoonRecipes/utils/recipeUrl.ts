import { useRoute } from 'vue-router'
import { queryRegions, type QueryRegion } from '@/shared/game/domain/region/regions'
import { oneOfParam } from '@/shared/uiKit/queryStorage/params'

export const recipeQueryKey = 'recipe'
export const recipeModeQueryKey = 'recipe-mode'
export const recipeRegionParam = oneOfParam(queryRegions, 'RU', { key: 'raccoonRecipes.region' })

export function readRecipeId(query: unknown): string | undefined {
  if (typeof query !== 'string') return undefined
  return /^[a-f0-9]{16}$/.test(query) ? query : undefined
}

export function recipeUrl(recipeId: string, region: QueryRegion, base: string) {
  const url = new URL('/services/raccoon-recipes', base)
  url.searchParams.set(recipeQueryKey, recipeId)
  if (region !== 'RU') url.searchParams.set('region', region)
  return url
}

export function recipeCanonical(url: URL) {
  return url.origin === 'https://wotstat.info' ? url.href : undefined
}

export function useRecipeLocation() {
  const route = useRoute()
  return (recipeId: string | undefined) => ({
    path: route.path,
    query: { ...route.query, [recipeQueryKey]: recipeId },
    hash: route.hash,
  })
}
