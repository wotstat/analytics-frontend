import type { RaidRecipe } from '../../utils/recipesQuery'
import { recipeIngredientCost, recipeRewardValue } from './rewardValue'

export const recipeSortOptions = [
  { value: 'newest', label: 'Сначала новые' },
  { value: 'popular', label: 'Сначала популярные' },
  { value: 'longest', label: 'Самые долгие' },
  { value: 'value', label: 'По ценности' },
  { value: 'profitability', label: 'Сначала выгодные' },
  { value: 'probability', label: 'Сначала вероятные' },
] as const

export type RecipeSort = typeof recipeSortOptions[number]['value']

function compareDiscoveryDate(a: RaidRecipe, b: RaidRecipe) {
  return b.discoveredAt - a.discoveredAt
}

export function comparePopularity(a: RaidRecipe, b: RaidRecipe) {
  return b.outcomeRaids - a.outcomeRaids
}

export function compareOutcomeChance(a: RaidRecipe, b: RaidRecipe) {
  return b.chance.raids - a.chance.raids
}

export function sortRecipes(
  recipes: Iterable<RaidRecipe>,
  sort: RecipeSort,
  grouped: boolean,
  selectedRewards: ReadonlySet<string>,
) {
  const data = [...recipes]
  if (sort === 'newest') return data.sort(compareDiscoveryDate)
  if (sort === 'popular') {
    return data.sort((a, b) => {
      const totalOrder = grouped ? b.totalRaids - a.totalRaids : 0
      return totalOrder || comparePopularity(a, b) || compareDiscoveryDate(a, b)
    })
  }

  const byProbability = sort === 'probability'
  const byProfitability = sort === 'profitability' || sort === 'longest'
  const groupedValues = new Map<string, { numerator: bigint, denominator: bigint }>()

  const valuedRecipes = data.map(recipe => {
    const weight = byProbability ? 1n : recipeRewardValue(recipe.rewards, selectedRewards, { inSilver: byProfitability })
    const numerator = weight * BigInt(recipe.chance.raids)

    const key = grouped ? recipe.recipeId : undefined
    const group = key === undefined ? undefined : groupedValues.get(key)
    if (group) {
      group.numerator += numerator
      return { recipe, value: group }
    }

    const ingredientCost = byProfitability ? recipeIngredientCost(recipe.ingredients) : 1n
    const value = { numerator, denominator: BigInt(recipe.chance.total) * ingredientCost }
    if (key !== undefined) groupedValues.set(key, value)
    return { recipe, value }
  })

  return valuedRecipes
    .sort((a, b) => {
      const missingValueOrder = Number(a.value.denominator === 0n) - Number(b.value.denominator === 0n)
      if (missingValueOrder) return missingValueOrder

      const valueOrder = a.value.numerator * b.value.denominator - b.value.numerator * a.value.denominator
      if (valueOrder !== 0n) return valueOrder > 0n ? -1 : 1

      const totalOrder = byProbability ? b.recipe.totalRaids - a.recipe.totalRaids : 0
      return totalOrder || comparePopularity(a.recipe, b.recipe) || compareDiscoveryDate(a.recipe, b.recipe)
    })
    .map(({ recipe }) => recipe)
}
