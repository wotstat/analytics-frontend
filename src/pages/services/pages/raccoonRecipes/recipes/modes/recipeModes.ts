import type { RaidRecipe } from '../../utils/recipesQuery'
import { equipmentUpgradeTier, isRecommendedRecipe } from './recommendedRecipes'

export const recipeModes = ['recommended', 'mastered', 'verified', 'all'] as const
export type RecipeMode = typeof recipeModes[number]

export const verifiedSameRewardMinRaids = 3
export const verifiedMixedRewardMinRaids = 5

export function selectRecipesByMode(recipes: readonly RaidRecipe[], mode: RecipeMode, grouped: boolean) {
  if (mode === 'all') return recipes
  if (mode === 'mastered') return recipes.filter(recipe => recipe.isMastered)
  if (mode === 'verified') {
    return recipes.filter(({ isMastered, outcomeRaids, totalRaids }) => {
      if (isMastered) return true
      const minimumRaids = outcomeRaids === totalRaids ? verifiedSameRewardMinRaids : verifiedMixedRewardMinRaids
      return totalRaids >= minimumRaids
    })
  }

  if (!grouped) return recipes.filter(recipe => equipmentUpgradeTier(recipe) !== undefined || isRecommendedRecipe(recipe))

  const recommended = recipes.filter(isRecommendedRecipe)
  const ingredientKeys = new Set(recommended.map(recipe => JSON.stringify(recipe.ingredients)))
  return recipes.filter(recipe => equipmentUpgradeTier(recipe) !== undefined || ingredientKeys.has(JSON.stringify(recipe.ingredients)))
}
