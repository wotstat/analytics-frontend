import type { RaidRecipe } from '../../utils/recipesQuery'
import { equipmentUpgradeTier } from '../modes/recommendedRecipes'

// Ключ — значение параметра recipe из ссылки на карточку.
const recipeOpeningLimits = new Map<string, number | 'unlimited'>([
  ['6acf59d83f49f406', 1], // ИС-3 с МЗ
  ['d8c7efe04bc1d659', 1], // ИСУ-152К
  ['9173d2cc6cd08cb0', 1], // E 75 TS
  ['d68993b1763fb31d', 1], // Senlac
  ['3c0133bfcc4af292', 1], // T25 Pilot 1

  ['cc90718aaa7979b5', 2],
  ['960a358e9650e107', 1],

  ['0fd0697c09d0a598', 1],
  ['09f5586bcce07c83', 2],

  ['3a1b39cc19d8898a', 1],
  ['1fe22adc2e65b990', 1],

  ['b2cb350b77638c9c', 5],
  ['3df1dcafe0866268', 5],
  ['1d9e7bfda9890e17', 5],

  ['a1ca0380d2ea08b5', 'unlimited'],
  ['153771b84579240d', 'unlimited'],
])

export function getRecipeOpeningLimit(recipe: RaidRecipe) {
  return recipeOpeningLimits.get(recipe.recipeId) ?? (equipmentUpgradeTier(recipe) === 2 ? 5 : undefined)
}
