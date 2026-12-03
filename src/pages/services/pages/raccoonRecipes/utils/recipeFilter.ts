import { resourceFilterId } from '../components/gameResource/resourceCatalog'
import type { RaidResource } from './recipesQuery'

export type IngredientSlots = [Set<string>, Set<string>, Set<string>]

const exclusionPrefix = 'not-'
const numericAmount = String.raw`\d+(?:[.,]\d+)?`
const amountPattern = new RegExp(`^${numericAmount}$`)
const amountSuffix = new RegExp(`-x(${numericAmount})$`)

export function isFilterAmount(amount: string) {
  return amountPattern.test(amount)
}

export function filterOptionKey(id: string, amount?: string, excluded = false) {
  const key = amount === undefined ? id : `${id}-x${amount}`
  return excluded ? exclusionPrefix + key : key
}

export function splitFilterOptionKey(key: string) {
  const excluded = key.startsWith(exclusionPrefix)
  const unsignedKey = excluded ? key.slice(exclusionPrefix.length) : key
  const suffix = amountSuffix.exec(unsignedKey)
  if (!suffix) return { id: unsignedKey, excluded }
  return { id: unsignedKey.slice(0, suffix.index), amount: suffix[1], excluded }
}

export function splitResourceSelection(selection: ReadonlySet<string>) {
  const included = new Set<string>()
  const excluded = new Set<string>()
  for (const key of selection) {
    if (key.startsWith(exclusionPrefix)) excluded.add(key.slice(exclusionPrefix.length))
    else included.add(key)
  }
  return { included, excluded }
}

type ResourceSelection = ReturnType<typeof splitResourceSelection>

export function matchesResource(selection: ReadonlySet<string>, [kind, tag, amount, , , variant]: RaidResource) {
  const id = resourceFilterId(kind, tag, variant)
  return selection.has(id) || (isFilterAmount(amount) && selection.has(filterOptionKey(id, amount)))
}

export function orderMatchingIngredients(ingredients: readonly RaidResource[], slots: readonly ResourceSelection[]) {
  if (slots.every(({ included, excluded }) => included.size === 0 && excluded.size === 0)) return ingredients

  const excludedIngredients = ingredients.reduce((mask, ingredient, index) => {
    const excluded = slots.some(slot => slot.excluded.size > 0 && matchesResource(slot.excluded, ingredient))
    return excluded ? mask | (1 << index) : mask
  }, 0)

  const order = ingredients.map(() => -1)

  function matchSlot(slot: number, usedIngredients: number): number | undefined {
    // Исключённый ингредиент допустим, только если его занял положительный выбор другого слота.
    if (slot === slots.length)
      return (excludedIngredients & ~usedIngredients) === 0 ? usedIngredients : undefined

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
