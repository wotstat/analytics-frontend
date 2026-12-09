import type { MetaContextDefinition } from '@/meta/context/utils/types'
import type { QueryRegion } from '@/shared/game/domain/region/regions'
import { expandRaidRecipeGroups, recipeGroupsQuery, recipesQueryOptions, type RaidRecipeGroup } from '../../utils/recipesQuery'
import { summarizeRecipe, type RecipeMetaData } from '../utils/recipeMetaData'

export const recipeMetaContext = {
  id: 'raccoon-recipes',
  initialWaitMs: 3_000,
  refreshIntervalMs: 60_000,
  load: async ({ query, signal }) => {
    const { data } = await query<RaidRecipeGroup>(recipeGroupsQuery(), {
      ...recipesQueryOptions,
      abortSignal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
    })

    const recipes = new Map<string, RecipeMetaData>()
    for (const group of data) {
      const recipe = summarizeRecipe(expandRaidRecipeGroups([group]))
      if (recipe) recipes.set(recipeMetaKey(group.region, group.recipeId), recipe)
    }

    return recipes
  },
} satisfies MetaContextDefinition

export const recipeMetaKey = (region: QueryRegion, id: string) => `${region}/${id}`
