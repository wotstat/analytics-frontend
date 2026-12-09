import {
  anyContainerFilterId, anyVehicleFilterId, compareResourceOrder, equipmentGroupKind, formatResourceAmount,
  getResource, getResourceCategory, resourceFilterId, resourceGroupFilterId,
} from '../resources/resourceCatalog'
import ingredientCatalog from '../resources/ingredients/ingredients.json'
import { filterOptionKey, isFilterAmount, splitFilterOptionKey } from '../utils/resourceSelection'
import type { RecipeFilterResource } from '../utils/recipesQuery'

export type FilterResource = {
  id: string
  groupId?: string
  kind: string
  tag: string
  variant: string
  label: string
  description: string | undefined
  category: string
  isCurrency: boolean
  isPremiumAccount: boolean
  amounts: string[]
  tiles: FilterResourceTile[]
}

export type FilterResourceTile = {
  key: string
  amount?: string
  quantityLabel?: string
}

type FilterOptionSection = {
  key: string
  label: string
  grouped: boolean
  tiles: { resource: FilterResource, tile: FilterResourceTile }[]
}

const amountOrder = new Intl.Collator('ru-RU', { numeric: true })
const sectionsAfter = new Map([
  ['category/Ресурсы', ['category/Усовершенствованное оборудование']],
  [resourceFilterId('currency', 'freeXP', ''), [resourceFilterId('resource', 'premiumPlus', ''), 'category/Премиум аккаунт']],
  ['category/Внешний вид', ['category/Оборудование T2', 'category/Оборудование T3']],
])

export function quantityLabel(amount: string | undefined, resource: Pick<FilterResource, 'isCurrency' | 'isPremiumAccount'>, compact = false) {
  if (amount === undefined) return 'Любое'
  return formatResourceAmount(amount, resource, { showSingle: true, compactMillions: compact })
}

function resourceTiles(resource: Pick<FilterResource, 'id' | 'groupId' | 'kind' | 'label' | 'isCurrency' | 'isPremiumAccount'>, amounts: readonly string[]): FilterResourceTile[] {
  const { id } = resource
  if (id === resource.groupId) {
    return [{ key: id, quantityLabel: id === anyVehicleFilterId ? resource.label : 'Любое' }]
  }
  if (resource.kind === 'lootbox') {
    return amounts.map(amount => ({
      key: filterOptionKey(id, amount),
      amount,
      quantityLabel: amounts.length > 1 ? quantityLabel(amount, resource) : undefined,
    }))
  }
  if (amounts.length <= 1) {
    const [amount] = amounts
    return [{ key: filterOptionKey(id, amount), amount }]
  }

  return [
    { key: id, quantityLabel: quantityLabel(undefined, resource) },
    ...amounts.map(amount => ({ key: filterOptionKey(id, amount), amount, quantityLabel: quantityLabel(amount, resource) })),
  ]
}

export function recipeFilterOptions(resources: readonly RecipeFilterResource[], source: RecipeFilterResource['source']) {
  type Entry = Omit<FilterResource, 'amounts' | 'tiles'> & {
    amounts: Set<string>
    sortOrder: number
  }
  const entries = new Map<string, Entry>()
  const groupIds = new Set<string>()

  function addResource(kind: string, tag: string, variant: string, amount?: string) {
    const id = resourceFilterId(kind, tag, variant)
    const existing = entries.get(id)
    if (existing) {
      if (amount !== undefined) existing.amounts.add(amount)
      return
    }

    const resource = getResource(tag, kind, variant)
    const { label, description, sortOrder, isCurrency, isPremiumAccount } = resource
    const groupId = resourceGroupFilterId(kind, tag, variant)
    if (groupId !== undefined) groupIds.add(groupId)
    entries.set(id, {
      id, groupId, kind, tag, variant, sortOrder, isCurrency, isPremiumAccount, description,
      label: label || tag || 'Неизвестный ресурс',
      category: getResourceCategory(kind, tag, resource),
      amounts: new Set(amount === undefined ? [] : [amount]),
    })
  }

  if (source === 'ingredients') {
    for (const { kind, tag, variant, options } of ingredientCatalog) {
      for (const { amount } of options) addResource(kind, tag, variant ?? '', String(amount))
    }
  }

  for (const resource of resources) {
    if (resource.source !== source) continue
    const { kind, tag, amount, variant } = resource
    addResource(kind, tag, variant, amount)
  }

  for (const id of groupIds) {
    if (id === anyContainerFilterId) addResource('lootbox', '', '')
    else if (id !== anyVehicleFilterId) addResource(equipmentGroupKind, id, '')
    else if (source === 'rewards') addResource('vehicle', '', '')
  }

  const sortedEntries = [...entries.values()].sort(compareResourceOrder)

  const resourcesById = new Map<string, FilterResource>()
  for (const { amounts, sortOrder, ...entry } of sortedEntries) {
    const sortedAmounts = [...amounts].filter(isFilterAmount).sort(amountOrder.compare)
    const resource = { ...entry, amounts: sortedAmounts, tiles: resourceTiles(entry, sortedAmounts) }
    if (resource.tiles.length > 0) resourcesById.set(resource.id, resource)
  }

  return resourcesById
}

export type RecipeFilterOptions = ReturnType<typeof recipeFilterOptions>

function normalizeSearchText(text: string) {
  return text.toLowerCase().replaceAll('ё', 'е').trim().replace(/\s+/g, ' ')
}

function parseSearchAmount(query: string) {
  const match = /^[xх×]?(\d+)(?:[.,](\d+))?(тыс(?:яч[аиу]?)?\.?|[kк]|млн\.?|[mм])?$/.exec(query.replaceAll(' ', ''))
  if (!match) return undefined

  const [, whole, decimals = '', unit] = match
  const isMillions = unit?.startsWith('м') || unit === 'm'
  let scale = 0
  if (unit) scale = isMillions ? 6 : 3

  const digits = decimals.padEnd(scale, '0')
  const integer = BigInt(whole + digits.slice(0, scale)).toString()
  const fraction = digits.slice(scale).replace(/0+$/, '')
  return fraction ? `${integer}.${fraction}` : integer
}

function searchFilterOptions(options: RecipeFilterOptions, input: string) {
  const query = normalizeSearchText(input)
  const resources = [...options.values()]
  if (!query) return resources

  const amount = parseSearchAmount(query)
  if (amount === undefined) {
    return resources.filter(({ label, description }) =>
      normalizeSearchText(label).includes(query) || normalizeSearchText(description ?? '').includes(query))
  }

  return resources.flatMap(resource => {
    const tiles = resource.tiles.filter(tile => tile.amount === amount)
    return tiles.length > 0 ? [{ ...resource, tiles }] : []
  })
}

export function filterOptionSections(options: RecipeFilterOptions, search: string) {
  const sections = new Map<string, FilterOptionSection>()

  for (const resource of searchFilterOptions(options, search)) {
    const grouped = resource.kind === 'lootbox' || resource.amounts.length <= 1
    const key = grouped ? `category/${resource.category}` : resource.id
    let section = sections.get(key)
    if (!section) {
      section = { key, label: grouped ? resource.category : resource.label, grouped, tiles: [] }
      sections.set(key, section)
    }

    const tiles = resource.tiles.map(tile => ({ resource, tile }))
    if (resource.id === resource.groupId) section.tiles.unshift(...tiles)
    else section.tiles.push(...tiles)
  }

  let ordered = [...sections.values()]
  for (const [key, followingKeys] of sectionsAfter) {
    const anchor = sections.get(key)
    if (!anchor) continue

    const following = followingKeys.map(key => sections.get(key)).filter(section => section !== undefined)
    ordered = ordered.filter(section => !following.includes(section))
    ordered.splice(ordered.indexOf(anchor) + 1, 0, ...following)
  }
  return ordered
}

export function getFilterOption(options: RecipeFilterOptions, key: string) {
  const { id, amount, excluded } = splitFilterOptionKey(key)
  const resource = options.get(id)
  if (!resource || (amount !== undefined && !resource.amounts.includes(amount))) return undefined
  if (resource.kind === 'lootbox' && amount === undefined && id !== anyContainerFilterId) return undefined
  return { key, resource, amount, excluded }
}
