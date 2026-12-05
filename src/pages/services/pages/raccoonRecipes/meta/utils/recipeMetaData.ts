import { formatOutcomeChance, formatRaidDurationRange } from '../../recipes/utils/recipeFormatting'
import { findResourceEntry, otherResources } from '../../resources/utils/resourceEntries'
import type { RaidRecipe, RaidResource } from '../../utils/recipesQuery'

const numberFormatter = new Intl.NumberFormat('ru-RU')

export type RecipeMetaData = {
  ingredients: RaidResource[]
  outcomes: { rewards: RaidResource[], raids: number }[]
  duration: string
  raids: number
  isMastered: boolean
}

export function summarizeRecipe(outcomes: readonly RaidRecipe[]): RecipeMetaData | undefined {
  if (outcomes.length === 0) return undefined

  const sorted = outcomes.toSorted((a, b) => b.outcomeRaids - a.outcomeRaids)
  const mostCommon = sorted[0]
  const durations = outcomes.map(outcome => outcome.baseDuration)

  return {
    ingredients: mostCommon.ingredients,
    outcomes: sorted.map(({ rewards, outcomeRaids }) => ({ rewards, raids: outcomeRaids })),
    duration: formatRaidDurationRange(Math.min(...durations), Math.max(...durations)),
    raids: mostCommon.totalRaids,
    isMastered: outcomes.some(outcome => outcome.isMastered),
  }
}

function recipeResourceLabel([kind, tag, , , , variant]: RaidResource, fallback: string) {
  return (findResourceEntry(tag, kind, variant)?.label ?? otherResources[tag]?.label ?? tag) || fallback
}

export function recipeMetaTags(recipe: RecipeMetaData) {
  const [mostCommon] = recipe.outcomes
  const ingredients = recipe.ingredients.map(item => resourceText(item, 'Неизвестный ингредиент')).join(' + ')
  const rewards = mostCommon.rewards.map(item => resourceText(item, 'Неизвестная награда')).join(', ')

  const hasLootTable = recipe.outcomes.length > 1
  const chance = formatOutcomeChance(mostCommon.raids, recipe.raids)
  const rewardLabel = hasLootTable ? `Самый частый результат (${chance})` : 'Результат'
  const reward = rewards ? `${rewardLabel} — ${rewards}.` : 'Награда не распознана.'
  const imageSummary = hasLootTable ? 'Таблица наград с шансами. ' : ''

  return {
    title: rewards ? `${rewards} — Рецепты енота Матраса` : 'Рецепт енота Матраса',
    description: `Рецепт — ${ingredients}. ${reward}`,
    imageAlt: `Рецепт енота Матраса: ${ingredients}. ${imageSummary}${reward}`,
  }
}

function resourceText(resource: RaidResource, fallback: string) {
  const label = recipeResourceLabel(resource, fallback)
  const amount = resource[2]
  if (!amount || amount === '1') return label
  const quantity = /^\d+$/.test(amount) ? numberFormatter.format(BigInt(amount)) : amount
  return `${label} ×${quantity}`
}
