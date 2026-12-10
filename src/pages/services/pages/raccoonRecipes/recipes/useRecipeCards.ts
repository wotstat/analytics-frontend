import { computed, type Ref } from 'vue'
import { orderMatchingIngredients, type IngredientSlots } from '../filters/matchIngredients'
import type { RaidRecipe, RaidResource } from '../utils/recipesQuery'
import { matchesResource, splitResourceSelection } from '../utils/resourceSelection'
import { selectRecipesByMode, type RecipeMode } from './modes/recipeModes'
import { equipmentRecipeGroups } from './modes/recommendedRecipes'
import { compareOutcomeChance, comparePopularity, sortRecipes, type RecipeSort } from './sort/sortRecipes'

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

  const outcomesById = computed(() => {
    const groups = new Map<string, RaidRecipe[]>()
    for (const recipe of recipes()) {
      const group = groups.get(recipe.recipeId)
      if (group) group.push(recipe)
      else groups.set(recipe.recipeId, [recipe])
    }

    for (const group of groups.values()) group.sort(compareOutcomeChance)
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
      const key = groupSimilar ? recipe.recipeId : JSON.stringify([recipe.recipeId, recipe.rewards])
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
        cards.get(recipe.recipeId)?.outcomes.push(recipe)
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

    const equipmentGroups = equipmentRecipeGroups.flatMap(({ key, heading, getVariant }) => {
      const members = sorted.filter(card => getVariant(card.recipe) !== undefined)
      if (members.length === 0) return []

      const variants = members.flatMap(card => card.outcomes.flatMap(recipe => getVariant(recipe) ?? []))
      const recipesByEquipment = new Map(variants.map(recipe => [recipe.rewards[0][1], recipe]))
      const durations = variants.map(recipe => recipe.baseDuration)
      const animatedCard = {
        key,
        animation: {
          heading,
          variants: [...recipesByEquipment.values()],
          minDuration: Math.min(...durations),
          maxDuration: Math.max(...durations),
          raidCount: variants.reduce((count, recipe) => count + recipe.outcomeRaids, 0),
          isMastered: variants.every(recipe => recipe.isMastered),
        },
      }

      return [{ first: members[0], members: new Set(members), animatedCard }]
    })

    return sorted.flatMap<typeof sorted[number] | typeof equipmentGroups[number]['animatedCard']>(card => {
      const group = equipmentGroups.find(({ members }) => members.has(card))
      if (!group) return [card]
      return card === group.first ? [group.animatedCard] : []
    })
  })

  return {
    cards,
    outcomesById,
  }
}

export type RecipeListCard = ReturnType<typeof useRecipeCards>['cards']['value'][number]
