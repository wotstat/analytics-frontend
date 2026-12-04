import type { RaidResource } from '../utils/recipesQuery'
import { matchesResource, type ResourceSelection } from '../utils/resourceSelection'

export type IngredientSlots = [Set<string>, Set<string>, Set<string>]

export function orderMatchingIngredients(ingredients: readonly RaidResource[], slots: readonly ResourceSelection[]) {
  if (slots.every(({ included, excluded }) => included.size === 0 && excluded.size === 0)) return ingredients

  const excludedIngredients = ingredients.reduce((mask, ingredient, index) => {
    const excluded = slots.some(slot => slot.excluded.size > 0 && matchesResource(slot.excluded, ingredient))
    return excluded ? mask | (1 << index) : mask
  }, 0)

  const order = ingredients.map(() => -1)

  function matchSlot(slot: number, usedIngredients: number): number | undefined {
    // Исключённый ингредиент допустим, только если его занял положительный выбор другого слота.
    if (slot === slots.length) {
      if (excludedIngredients & ~usedIngredients) return undefined
      return usedIngredients
    }

    const { included, excluded } = slots[slot]
    if (included.size === 0) return matchSlot(slot + 1, usedIngredients)

    // Сначала пробуем оставить ингредиент на его исходной позиции.
    for (let offset = 0; offset < ingredients.length; offset++) {
      const index = (slot + offset) % ingredients.length
      const bit = 1 << index
      const ingredient = ingredients[index]
      if (usedIngredients & bit || !matchesResource(included, ingredient)) continue
      if (excluded.size > 0 && matchesResource(excluded, ingredient)) continue

      const matched = matchSlot(slot + 1, usedIngredients | bit)
      if (matched === undefined) continue
      order[slot] = index
      return matched
    }
  }

  const usedIngredients = matchSlot(0, 0)
  if (usedIngredients === undefined) return undefined

  const remaining = ingredients.filter((_, index) => !(usedIngredients & (1 << index)))
  let next = 0
  return order.map(index => index === -1 ? remaining[next++] : ingredients[index])
}
