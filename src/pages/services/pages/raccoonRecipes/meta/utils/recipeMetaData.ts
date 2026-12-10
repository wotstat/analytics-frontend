import { compareOutcomeChance } from '../../recipes/sort/sortRecipes'
import { formatOutcomeChance, formatRaidDurationRange } from '../../recipes/utils/recipeFormatting'
import { findResourceEntry, resourceName } from '../../resources/utils/resourceEntries'
import type { RaidRecipe, RaidResource, RecipeChanceSample } from '../../utils/recipesQuery'

const numberFormatter = new Intl.NumberFormat('ru-RU')

export type RecipeMetaData = {
  ingredients: RaidResource[]
  outcomes: { rewards: RaidResource[], chance: RecipeChanceSample }[]
  duration: string
  raids: number
  isMastered: boolean
}

export function summarizeRecipe(outcomes: readonly RaidRecipe[]): RecipeMetaData | undefined {
  if (outcomes.length === 0) return undefined

  const sorted = outcomes.toSorted(compareOutcomeChance)
  const mostCommon = sorted[0]
  const durations = outcomes.map(outcome => outcome.baseDuration)

  return {
    ingredients: mostCommon.ingredients,
    outcomes: sorted.map(({ rewards, chance }) => ({ rewards, chance })),
    duration: formatRaidDurationRange(Math.min(...durations), Math.max(...durations)),
    raids: mostCommon.totalRaids,
    isMastered: outcomes.some(outcome => outcome.isMastered),
  }
}

export function recipeMetaTags(recipe: RecipeMetaData) {
  const [mostCommon] = recipe.outcomes
  const hasLootTable = recipe.outcomes.length > 1
  const chance = formatOutcomeChance(mostCommon.chance)
  const rewardLabel = hasLootTable ? `Самый частый результат (${chance})` : 'Результат'
  const imageSummary = hasLootTable ? 'Таблица наград с шансами. ' : ''

  const formatResources = (groupAmounts: boolean) => {
    const ingredients = recipe.ingredients.map(item => resourceText(item, 'Неизвестный ингредиент', groupAmounts)).join(' + ')
    const rewards = mostCommon.rewards.map(item => resourceText(item, 'Неизвестная награда', groupAmounts)).join(', ')
    const reward = rewards ? `${rewardLabel} — ${rewards}.` : 'Награда не распознана.'
    return { ingredients, rewards, reward }
  }
  const { ingredients, rewards, reward } = formatResources(true)
  const description = formatResources(false)

  return {
    title: rewards ? `${rewards} — Рецепты енота Матраса` : 'Рецепт енота Матраса',
    description: `Рецепт — ${description.ingredients}. ${description.reward}`,
    imageAlt: `Рецепт енота Матраса: ${ingredients}. ${imageSummary}${reward}`,
  }
}

function resourceText([kind, tag, amount, , , variant]: RaidResource, fallback: string, groupAmounts: boolean) {
  const label = (findResourceEntry(tag, kind, variant)?.label ?? resourceName(kind, tag)) || fallback
  if (!amount || amount === '1') return label
  const quantity = groupAmounts && /^\d+$/.test(amount) ? numberFormatter.format(BigInt(amount)) : amount
  return `${label} ×${quantity}`
}
