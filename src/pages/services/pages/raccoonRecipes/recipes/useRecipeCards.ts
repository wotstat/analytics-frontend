import { computed, type Ref } from 'vue'
import { orderMatchingIngredients, type IngredientSlots } from '../filters/matchIngredients'
import type { RaidRecipe, RaidResource } from '../utils/recipesQuery'
import { matchesResource, splitResourceSelection } from '../utils/resourceSelection'
import { selectRecipesByMode, type RecipeMode } from './modes/recipeModes'
import { equipmentUpgradeTier, equipmentUpgradeTiers } from './modes/recommendedRecipes'
import { comparePopularity, sortRecipes, type RecipeSort } from './sort/sortRecipes'

type RecipeCardOptions = {
  ingredients: Readonly<Ref<IngredientSlots>>
  rewards: Readonly<Ref<ReadonlySet<string>>>
  mode: Readonly<Ref<RecipeMode>>
  grouped: Readonly<Ref<boolean>>
  sort: Readonly<Ref<RecipeSort>>
}

type RecipeCardData = {
  key: string
  recipe: RaidRecipe
  ingredients: readonly RaidResource[]
  outcomes: RaidRecipe[]
}

export function useRecipeCards(
  recipes: () => readonly RaidRecipe[],
  { ingredients, rewards, mode, grouped, sort }: RecipeCardOptions,
) {
  const recipesInMode = computed(() => selectRecipesByMode(recipes(), mode.value, grouped.value))
  const rewardSelection = computed(() => splitResourceSelection(rewards.value))

  const recipesWithAllowedRewards = computed(() => {
    const { excluded } = rewardSelection.value
    if (excluded.size === 0) return recipesInMode.value
    return recipesInMode.value.filter(recipe => !recipe.rewards.some(reward => matchesResource(excluded, reward)))
  })

  const filteredRecipes = computed(() => {
    const slots = ingredients.value.map(splitResourceSelection)
    const { included } = rewardSelection.value
    const matching = new Map<RaidRecipe, readonly RaidResource[]>()

    for (const recipe of recipesWithAllowedRewards.value) {
      if (included.size > 0 && !recipe.rewards.some(reward => matchesResource(included, reward))) continue

      const orderedIngredients = orderMatchingIngredients(recipe.ingredients, slots)
      if (orderedIngredients) matching.set(recipe, orderedIngredients)
    }
    return matching
  })

  const randomOutcomesByIngredients = computed(() => {
    const groups = new Map<string, RaidRecipe[]>()
    for (const recipe of recipes()) {
      if (recipe.outcomeRaids === recipe.totalRaids) continue

      const key = JSON.stringify(recipe.ingredients)
      const group = groups.get(key)
      if (group) group.push(recipe)
      else groups.set(key, [recipe])
    }

    for (const group of groups.values()) group.sort(comparePopularity)
    return groups
  })

  const sortedCards = computed(() => {
    const matchingRecipes = filteredRecipes.value
    const sortMode = sort.value
    const groupSimilar = grouped.value
    const { included } = rewardSelection.value
    const sortedRecipes = sortRecipes(matchingRecipes.keys(), sortMode, groupSimilar, included)
    const cards = new Map<string, RecipeCardData>()

    for (const recipe of sortedRecipes) {
      const key = JSON.stringify(groupSimilar ? recipe.ingredients : [recipe.ingredients, recipe.rewards])
      const card = cards.get(key)
      if (card) {
        card.outcomes.push(recipe)
        continue
      }

      cards.set(key, {
        key,
        recipe,
        ingredients: matchingRecipes.get(recipe) ?? recipe.ingredients,
        outcomes: [recipe],
      })
    }

    if (groupSimilar && included.size > 0) {
      for (const recipe of recipesWithAllowedRewards.value) {
        if (matchingRecipes.has(recipe)) continue
        cards.get(JSON.stringify(recipe.ingredients))?.outcomes.push(recipe)
      }
    }

    const result = [...cards.values()].map(card => {
      let minDuration = card.recipe.baseDuration
      let maxDuration = minDuration
      for (const { baseDuration } of card.outcomes) {
        minDuration = Math.min(minDuration, baseDuration)
        maxDuration = Math.max(maxDuration, baseDuration)
      }
      return { ...card, minDuration, maxDuration }
    })
    if (sortMode !== 'longest') return result

    // При равных длительности и числе походов сохраняем порядок по выгодности.
    return result.sort((a, b) => {
      const durationOrder = b.maxDuration - a.maxDuration
      if (durationOrder) return durationOrder
      return groupSimilar ? b.recipe.totalRaids - a.recipe.totalRaids : comparePopularity(a.recipe, b.recipe)
    })
  })

  const cards = computed(() => {
    const sorted = sortedCards.value
    if (mode.value !== 'recommended') return sorted

    const upgradeGroups = equipmentUpgradeTiers.flatMap(tier => {
      const upgrades = sorted.filter(card => equipmentUpgradeTier(card.recipe) === tier)
      if (upgrades.length === 0) return []

      const upgradeRecipes = upgrades.flatMap(card => card.outcomes.filter(recipe => equipmentUpgradeTier(recipe) === tier))
      const recipesByEquipment = new Map(upgradeRecipes.map(recipe => [recipe.ingredients[0][1], recipe]))
      const variants = [...recipesByEquipment.values()].map(({ ingredients, rewards }) =>
        [ingredients[0], ingredients[1], ingredients[2], rewards[0]] as const)
      const durations = upgradeRecipes.map(recipe => recipe.baseDuration)
      const upgradeCard = {
        key: `equipment-upgrade-${tier}`,
        animation: {
          heading: `Улучшение до T${tier}`,
          variants,
          minDuration: Math.min(...durations),
          maxDuration: Math.max(...durations),
          raidCount: upgradeRecipes.reduce((count, recipe) => count + recipe.outcomeRaids, 0),
          isMastered: upgradeRecipes.every(recipe => recipe.isMastered),
        },
      }

      return [{ first: upgrades[0], members: new Set(upgrades), upgradeCard }]
    })

    return sorted.flatMap<typeof sorted[number] | typeof upgradeGroups[number]['upgradeCard']>(card => {
      const group = upgradeGroups.find(({ members }) => members.has(card))
      if (!group) return [card]
      return card === group.first ? [group.upgradeCard] : []
    })
  })

  return {
    cards,
    randomOutcomesFor: (recipe: RaidRecipe) => randomOutcomesByIngredients.value.get(JSON.stringify(recipe.ingredients)),
  }
}
