import { formatResourceAmount, getResource, resourceFilterId, type ResourceOverlay } from '../resources/resourceCatalog'
import ingredientCatalog from '../resources/ingredients/ingredients.json'
import { anyVehicleFilterId, filterOptionKey, isFilterAmount, splitFilterOptionKey } from '../utils/resourceSelection'
import type { RaidRecipe } from '../utils/recipesQuery'

export type FilterResource = {
  id: string
  kind: string
  tag: string
  variant: string
  label: string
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

const categoryByKind: Partial<Record<string, string>> = {
  currency: 'Ресурсы',
  token: 'Ресурсы',
  resource: 'Ресурсы',
  lootbox: 'Контейнеры',
  lootboxKey: 'Контейнеры',
  vehicle: 'Техника',
  rentedVehicle: 'Техника',
  removedVehicle: 'Техника',
  booster: 'Личные резервы',
  crewBook: 'Учебные материалы',
  recruit: 'Члены экипажа',
  equip: 'Оборудование',
  customization: 'Внешний вид',
}

const petCareCategory = 'Уход за Матрасом'
const petCareTags = ['nyrfood', 'nyrfun', 'nyractiv']
const categorySortOrder: Partial<Record<string, number>> = {
  Контейнеры: -2,
  Техника: -1,
  // Эти разделы идут сразу после свободного опыта с весом 150.
  'Члены экипажа': 151,
  'Внешний вид': 152,
  [petCareCategory]: 153,
}

function resourceCategory(kind: string, tag: string, overlay?: ResourceOverlay) {
  if (kind === 'currency' && petCareTags.includes(tag)) return petCareCategory
  if (overlay?.kind === 'modernization') {
    return overlay.tier === 1 ? 'Оборудование' : `Оборудование T${overlay.tier}`
  }
  if (overlay?.kind === 'directive' || /BattleBooster\d*$/.test(tag)) return 'Предбоевые инструкции'
  return categoryByKind[kind] ?? 'Прочее'
}

const amountOrder = new Intl.Collator('ru-RU', { numeric: true })

export function quantityLabel(amount: string | undefined, resource: Pick<FilterResource, 'isCurrency' | 'isPremiumAccount'>, compact = false) {
  if (amount === undefined) return 'Любое'
  return formatResourceAmount(amount, resource, { showSingle: true, compactMillions: compact })
}

function resourceTiles(resource: Pick<FilterResource, 'id' | 'label' | 'isCurrency' | 'isPremiumAccount'>, amounts: readonly string[]): FilterResourceTile[] {
  const { id } = resource
  if (id === anyVehicleFilterId) return [{ key: id, quantityLabel: resource.label }]
  if (amounts.length <= 1) {
    const [amount] = amounts
    return [{ key: filterOptionKey(id, amount), amount }]
  }

  return [
    { key: id, quantityLabel: quantityLabel(undefined, resource) },
    ...amounts.map(amount => ({ key: filterOptionKey(id, amount), amount, quantityLabel: quantityLabel(amount, resource) })),
  ]
}

export function recipeFilterOptions(recipes: readonly RaidRecipe[], source: 'ingredients' | 'rewards') {
  type Entry = Omit<FilterResource, 'amounts' | 'tiles'> & {
    amounts: Set<string>
    sortOrder: number
  }
  const entries = new Map<string, Entry>()

  function addResource(kind: string, tag: string, variant: string, amount?: string) {
    const id = resourceFilterId(kind, tag, variant)
    const existing = entries.get(id)
    if (existing) {
      if (amount !== undefined) existing.amounts.add(amount)
      return
    }

    const { label, sortOrder, isCurrency, isPremiumAccount, overlay } = getResource(tag, kind, variant)
    entries.set(id, {
      id, kind, tag, variant, sortOrder, isCurrency, isPremiumAccount,
      label: label || tag || 'Неизвестный ресурс',
      category: isPremiumAccount ? 'Премиум аккаунт' : resourceCategory(kind, tag, overlay),
      amounts: new Set(amount === undefined ? [] : [amount]),
    })
  }

  if (source === 'ingredients') {
    for (const { kind, tag, variant, options } of ingredientCatalog) {
      for (const { amount } of options) addResource(kind, tag, variant ?? '', String(amount))
    }
  }

  for (const recipe of recipes) {
    for (const [kind, tag, amount, , , variant] of recipe[source]) addResource(kind, tag, variant, amount)
  }

  if (source === 'rewards' && [...entries.values()].some(entry => entry.kind === 'vehicle')) {
    addResource('vehicle', '', '')
  }

  const sortedEntries = [...entries.values()].sort((a, b) =>
    (categorySortOrder[a.category] ?? a.sortOrder) - (categorySortOrder[b.category] ?? b.sortOrder)
    || a.sortOrder - b.sortOrder || a.label.localeCompare(b.label, 'ru') || a.id.localeCompare(b.id))

  const resourcesById = new Map<string, FilterResource>()
  for (const { amounts, sortOrder, ...entry } of sortedEntries) {
    const sortedAmounts = [...amounts].filter(isFilterAmount).sort(amountOrder.compare)
    const resource = { ...entry, amounts: sortedAmounts, tiles: resourceTiles(entry, sortedAmounts) }
    resourcesById.set(resource.id, resource)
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
  if (amount === undefined) return resources.filter(resource => normalizeSearchText(resource.label).includes(query))

  return resources.flatMap(resource => {
    const tiles = resource.tiles.filter(tile => tile.amount === amount)
    return tiles.length > 0 ? [{ ...resource, tiles }] : []
  })
}

export function filterOptionSections(options: RecipeFilterOptions, search: string) {
  const sections = new Map<string, FilterOptionSection>()

  for (const resource of searchFilterOptions(options, search)) {
    const grouped = resource.amounts.length <= 1
    const key = grouped ? `category/${resource.category}` : resource.id
    let section = sections.get(key)
    if (!section) {
      section = { key, label: grouped ? resource.category : resource.label, grouped, tiles: [] }
      sections.set(key, section)
    }

    section.tiles.push(...resource.tiles.map(tile => ({ resource, tile })))
  }

  return [...sections.values()]
}

export function getFilterOption(options: RecipeFilterOptions, key: string) {
  const { id, amount, excluded } = splitFilterOptionKey(key)
  const resource = options.get(id)
  if (!resource || (amount !== undefined && !resource.amounts.includes(amount))) return undefined
  return { key, resource, amount, excluded }
}
