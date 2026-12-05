import type { RaidRecipe } from '../../utils/recipesQuery'
import { isEquipmentRecommendation, recommendationSection } from './recommendedRecipes'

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

  if (!grouped) {
    return recipes.filter(recipe => isEquipmentRecommendation(recipe) || recommendationSection(recipe) !== undefined)
  }

  const recommended = recipes.filter(recipe => recommendationSection(recipe) !== undefined)
  const recommendedIds = new Set(recommended.map(recipe => recipe.recipeId))
  return recipes.filter(recipe => isEquipmentRecommendation(recipe) || recommendedIds.has(recipe.recipeId))
}
