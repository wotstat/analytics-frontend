import { resourceFilterId } from '../components/gameResource/resourceCatalog'
import type { RaidResource } from './recipesQuery'

export type IngredientSlots = [Set<string>, Set<string>, Set<string>]

const numericAmount = String.raw`\d+(?:[.,]\d+)?`
const amountPattern = new RegExp(`^${numericAmount}$`)
const amountSuffix = new RegExp(`-x(${numericAmount})$`)

export function isFilterAmount(amount: string) {
  return amountPattern.test(amount)
}

export function filterOptionKey(id: string, amount?: string) {
  return amount === undefined ? id : `${id}-x${amount}`
}

export function splitFilterOptionKey(key: string) {
  const suffix = amountSuffix.exec(key)
  if (!suffix) return { id: key }
  return { id: key.slice(0, suffix.index), amount: suffix[1] }
}

export function matchesResource(selection: ReadonlySet<string>, [kind, tag, amount, , , variant]: RaidResource) {
  const id = resourceFilterId(kind, tag, variant)
  return selection.has(id) || (isFilterAmount(amount) && selection.has(filterOptionKey(id, amount)))
}

export function orderMatchingIngredients(ingredients: readonly RaidResource[], slots: IngredientSlots) {
  if (slots.every(selection => selection.size === 0)) return ingredients

  const order = ingredients.map(() => -1)

  function matchSlot(slot: number, usedIngredients: number): number | undefined {
    if (slot === slots.length) return usedIngredients

    const selection = slots[slot]
    if (selection.size === 0) return matchSlot(slot + 1, usedIngredients)

    // Сначала пробуем оставить ингредиент на его исходной позиции.
    for (let offset = 0; offset < ingredients.length; offset++) {
      const index = (slot + offset) % ingredients.length
      const bit = 1 << index
      if (usedIngredients & bit || !matchesResource(selection, ingredients[index])) continue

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
