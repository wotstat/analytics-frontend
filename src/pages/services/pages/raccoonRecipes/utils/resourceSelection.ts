import { resourceFilterId, resourceGroupFilterId } from '../resources/resourceCatalog'
import type { RaidResource } from './recipesQuery'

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

export type ResourceSelection = ReturnType<typeof splitResourceSelection>

export function matchesResource(selection: ReadonlySet<string>, [kind, tag, amount, , , variant]: RaidResource) {
  const id = resourceFilterId(kind, tag, variant)
  if (kind !== 'lootbox' && selection.has(id)) return true
  if (isFilterAmount(amount) && selection.has(filterOptionKey(id, amount))) return true
  const groupId = resourceGroupFilterId(kind, tag, variant)
  return groupId !== undefined && selection.has(groupId)
}
