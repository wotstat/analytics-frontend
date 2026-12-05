import type { MetaContextDefinition } from '@/meta/context/utils/types'
import type { QueryRegion } from '@/shared/game/domain/region/regions'
import { prepareRaidRecipes, recipesQuery, recipesQueryOptions, type RaidRecipe, type RaidRecipeRow } from '../../utils/recipesQuery'
import { summarizeRecipe, type RecipeMetaData } from '../utils/recipeMetaData'

export const recipeMetaContext = {
  id: 'raccoon-recipes',
  initialWaitMs: 3_000,
  refreshIntervalMs: 60_000,
  load: async ({ query, signal }) => {
    const { data } = await query<RaidRecipeRow>(recipesQuery(), {
      ...recipesQueryOptions,
      abortSignal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
    })

    const groups = new Map<string, RaidRecipe[]>()
    for (const recipe of prepareRaidRecipes(data)) {
      const key = recipeMetaKey(recipe.region, recipe.recipeId)
      const group = groups.get(key)
      if (group) group.push(recipe)
      else groups.set(key, [recipe])
    }

    const recipes = new Map<string, RecipeMetaData>()
    for (const [key, outcomes] of groups) {
      const recipe = summarizeRecipe(outcomes)
      if (recipe) recipes.set(key, recipe)
    }

    return recipes
  },
} satisfies MetaContextDefinition

export const recipeMetaKey = (region: QueryRegion, id: string) => `${region}/${id}`
