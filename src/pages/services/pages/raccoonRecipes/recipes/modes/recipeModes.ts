import type { RaidRecipe } from '../../utils/recipesQuery'
import { hasVehicleReward, isEquipmentRecommendation, recommendationSection } from './recommendedRecipes'

export const recipeModes = ['recommended', 'mastered', 'verified', 'changed', 'all', 'favorites'] as const
export type RecipeMode = typeof recipeModes[number]

export const verifiedSameRewardMinRaids = 5
export const verifiedMixedRewardMinRaids = 10

export function selectRecipesByMode(recipes: readonly RaidRecipe[], mode: RecipeMode, grouped: boolean) {
  if (mode === 'all' || mode === 'favorites') return recipes
  if (mode === 'changed') return recipes.filter(recipe => recipe.chanceChange !== undefined)
  if (mode === 'mastered') return recipes.filter(recipe => recipe.isMastered)

  if (mode === 'verified') {
    const vehicleRecipes = grouped ? recipes.filter(hasVehicleReward) : []
    const vehicleRecipeIds = new Set(vehicleRecipes.map(recipe => recipe.recipeId))

    return recipes.filter(recipe => {
      const { recipeId, isMastered, outcomeRaids, totalRaids } = recipe
      if (isMastered) return true
      const hasVehicle = grouped ? vehicleRecipeIds.has(recipeId) : hasVehicleReward(recipe)
      if (hasVehicle) return true

      if (outcomeRaids === totalRaids) return totalRaids >= verifiedSameRewardMinRaids
      return totalRaids >= verifiedMixedRewardMinRaids
    })
  }

  if (!grouped) {
    return recipes.filter(recipe => isEquipmentRecommendation(recipe) || recommendationSection(recipe) !== undefined)
  }

  const recommended = recipes.filter(recipe => recommendationSection(recipe) !== undefined)
  const recommendedIds = new Set(recommended.map(recipe => recipe.recipeId))
  return recipes.filter(recipe => isEquipmentRecommendation(recipe) || recommendedIds.has(recipe.recipeId))
}
