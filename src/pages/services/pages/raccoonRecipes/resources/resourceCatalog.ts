import { countLocalize, crewBookName, getArtefactName, getTankName } from '@/shared/i18n/i18n'
import type { RaidResource } from '../utils/recipesQuery'
import Modernized1 from './overlays/modernized-1.png'
import Modernized2 from './overlays/modernized-2.png'
import Modernized3 from './overlays/modernized-3.png'
import EquipmentBooster from './overlays/equipmentBooster.png'
import SkillBooster from './overlays/skillBooster.png'
import DeluxeEquipment from './overlays/delux.png'
import TrophyBasic from './overlays/trophy-basic.png'
import TrophyUpgraded from './overlays/trophy-upgraded.png'
import AnyContainerIcon from './rewards/any-container.png'
import RecruitIcon from './rewards/tankman.png'
import { findResourceEntry, otherResources, resourceEntries } from './utils/resourceEntries'

const resourceIcons = import.meta.glob<string>(['./ingredients/*.png', './rewards/*.png'], {
  eager: true,
  import: 'default',
})

type ResourceOverlay = { icon: string, kind: 'equipment' | 'directive', glowColor?: string }

const modernizedGlowColor = '#FF9900CF'

const resourceOverlays = new Map<string, ResourceOverlay>([
  ['modernized_1', { icon: Modernized1, kind: 'equipment', glowColor: modernizedGlowColor }],
  ['modernized_2', { icon: Modernized2, kind: 'equipment', glowColor: modernizedGlowColor }],
  ['modernized_3', { icon: Modernized3, kind: 'equipment', glowColor: modernizedGlowColor }],
  ['equipmentBooster', { icon: EquipmentBooster, kind: 'directive' }],
  ['skillBooster', { icon: SkillBooster, kind: 'directive' }],
  ['deluxe', { icon: DeluxeEquipment, kind: 'equipment', glowColor: '#A036FFCF' }],
  ['trophy-basic', { icon: TrophyBasic, kind: 'equipment' }],
  ['trophy-upgraded', { icon: TrophyUpgraded, kind: 'equipment' }],
])

const resourceIdByKey = new Map(resourceEntries.map(({ id, kind, tag, variant }) => [resourceKey(kind, tag, variant), id]))

export const equipmentGroupKind = 'equipment-group'

const equipmentFilters = [
  { id: 'any-equipment-t1', overlay: 'modernized_1', category: 'Оборудование', label: 'Любое оборудование Т1', sortOrder: 559 },
  { id: 'any-equipment-t2', overlay: 'modernized_2', category: 'Оборудование T2', label: 'Любое оборудование Т2', sortOrder: 510 },
  { id: 'any-equipment-t3', overlay: 'modernized_3', category: 'Оборудование T3', label: 'Любое оборудование Т3', sortOrder: 554 },
  { id: 'any-deluxe-equipment', overlay: 'deluxe', category: 'Усовершенствованное оборудование', label: 'Любое усовершенствованное оборудование', sortOrder: 569 },
  { id: 'any-trophy-basic', overlay: 'trophy-basic', category: 'Трофейное оборудование', label: 'Любое трофейное оборудование', sortOrder: 580 },
  { id: 'any-trophy-upgraded', overlay: 'trophy-upgraded', category: 'Трофейное оборудование с наладкой', label: 'Любое трофейное оборудование с наладкой', sortOrder: 590 },
]
const equipmentFilterById = new Map(equipmentFilters.map(filter => [filter.id, filter]))
const equipmentFilterByOverlay = new Map(equipmentFilters.map(filter => [filter.overlay, filter]))
const equipmentFilterByResource = new Map(resourceEntries.flatMap(({ kind, tag, variant, overlay }) => {
  const filter = equipmentFilterByOverlay.get(overlay ?? '')
  return filter ? [[resourceKey(kind, tag, variant), filter] as const] : []
}))

export const anyVehicleFilterId = resourceFilterId('vehicle', '', '')
export const anyContainerFilterId = 'any-container'

export function resourceGroupFilterId(kind: string, tag: string, variant: string) {
  if (kind === 'vehicle') return anyVehicleFilterId
  if (kind === 'lootbox') return anyContainerFilterId
  if (kind === equipmentGroupKind) return equipmentFilterById.get(tag)?.id
  return equipmentFilterByResource.get(resourceKey(kind, tag, variant))?.id
}

const sortOrderByKind: Partial<Record<string, number>> = {
  lootbox: 29,
  lootboxKey: 39,
  currency: 199,
  token: 199,
  booster: 299,
  equip: 399,
  crewBook: 499,
  item: 599,
  customization: 669,
  recruit: 670,
  resource: 699,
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

const numberFormatter = new Intl.NumberFormat('ru-RU')
const millionsFormatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })

export function getResource(tag: string, kind?: string, variant?: string) {
  const resource = findResourceEntry(tag, kind, variant)
  const resourceKind = resource?.kind ?? kind
  const overlayId = resource?.overlay ?? ''
  const isAnyContainer = resourceKind === 'lootbox' && tag === ''
  const equipmentFilter = kind === equipmentGroupKind ? equipmentFilterById.get(tag) : undefined
  const filterIcon = equipmentFilter && resourceOverlays.get(equipmentFilter.overlay)?.icon
  const icon = isAnyContainer ? AnyContainerIcon : resource && (resourceIcons[`./${resource.source}/${resource.icon}`]
    ?? resourceIcons[`./ingredients/${resource.icon}`])

  return {
    label: equipmentFilter?.label ?? resource?.label ?? resourceName(kind, tag),
    description: resource?.description,
    icon: filterIcon ?? icon ?? (resourceKind === 'recruit' ? RecruitIcon : undefined),
    vehicleName: resourceKind === 'vehicle' && tag ? getTankName(tag, true) : undefined,
    isAnyContainer,
    isEquipmentFilter: equipmentFilter !== undefined,
    equipmentCategory: (equipmentFilter ?? equipmentFilterByOverlay.get(overlayId))?.category,
    overlay: resourceOverlays.get(overlayId),
    overlayId,
    isCurrency: resourceKind === 'currency',
    isPremiumAccount: resourceKind === 'resource' && ['premium', 'premiumPlus', 'premiumVip'].includes(tag),
    sortOrder: equipmentFilter?.sortOrder ?? resource?.sortOrder ?? otherResources[tag]?.sortOrder ?? sortOrderByKind[kind ?? ''] ?? 900,
  }
}

export function getResourceCategory(
  kind: string,
  tag: string,
  { isPremiumAccount, overlay, equipmentCategory }: Pick<ReturnType<typeof getResource>, 'isPremiumAccount' | 'overlay' | 'equipmentCategory'>,
) {
  if (isPremiumAccount) return 'Премиум аккаунт'
  if (kind === 'currency' && petCareTags.includes(tag)) return petCareCategory
  if (equipmentCategory) return equipmentCategory
  if (overlay?.kind === 'directive' || /BattleBooster\d*$/.test(tag)) return 'Предбоевые инструкции'
  return categoryByKind[kind] ?? 'Прочее'
}

type OrderedResource = { id: string, label: string, category: string, sortOrder: number }

export function compareResourceOrder(a: OrderedResource, b: OrderedResource) {
  const aCategoryOrder = categorySortOrder[a.category] ?? a.sortOrder
  const bCategoryOrder = categorySortOrder[b.category] ?? b.sortOrder
  return aCategoryOrder - bCategoryOrder
    || a.sortOrder - b.sortOrder
    || a.label.localeCompare(b.label, 'ru')
    || a.id.localeCompare(b.id)
}

function resourceKey(kind: string, tag: string, variant = '') {
  return `${kind}/${tag}/${variant}`
}

export function resourceFilterId(kind: string, tag: string, variant: string) {
  if (kind === 'lootbox' && tag === '') return anyContainerFilterId
  if (kind === equipmentGroupKind && equipmentFilterById.has(tag)) return tag
  const id = resourceIdByKey.get(resourceKey(kind, tag, variant))
  // Суффикс -x с числом зарезервирован для количества.
  if (id !== undefined) return id.replace(/-x(?=\d)/g, '-%78')

  const parts = variant ? [kind, tag, variant] : [kind, tag]
  const slug = parts.map(part => encodeURIComponent(part).replaceAll('-', '%2D')).join('-')
  return `reward-${slug}`.replace(/-x(?=\d)/g, '-%78')
}

export function formatResourceAmount(
  amount: string | number | undefined,
  { isCurrency, isPremiumAccount }: { isCurrency: boolean, isPremiumAccount: boolean },
  { showSingle = false, compactMillions = false } = {},
) {
  if (amount === undefined) return ''
  const text = String(amount)
  if (text === '1' && !showSingle && !isPremiumAccount) return ''
  if (!/^\d+$/.test(text)) return text

  const value = BigInt(text)
  if (isPremiumAccount) return `${numberFormatter.format(value)} ${countLocalize(Number(value), 'день', 'дня', 'дней')}`

  const prefix = isCurrency ? '' : 'x'
  if (compactMillions && value >= 1_000_000n) {
    return `${prefix}${millionsFormatter.format(Number(value) / 1_000_000)}M`
  }
  return `${prefix}${numberFormatter.format(value)}`
}

export function formatRecipeResource([kind, tag, amount, , , variant]: RaidResource) {
  const resource = getResource(tag, kind, variant)
  return {
    kind,
    tag,
    variant,
    label: resource.label,
    description: resource.description,
    hasIcon: Boolean(resource.icon || resource.vehicleName),
    quantity: formatResourceAmount(amount, resource, { showSingle: true }),
  }
}

function resourceName(kind: string | undefined, tag: string) {
  switch (kind) {
    case 'lootbox': return tag || 'Любой контейнер'
    case 'item': return getArtefactName(tag)
    case 'crewBook': return crewBookName(tag)
    case 'recruit': return 'Член экипажа'
    case 'vehicle': return getTankName(tag)
    case 'rentedVehicle': return `Аренда · ${getTankName(tag)}`
    case 'removedVehicle': return `Списано · ${getTankName(tag)}`
    case 'vehicleCompensation': return `Компенсация · ${getTankName(tag)}`
    case 'itemCompensation': return `Компенсация · ${tag}`
    default: return otherResources[tag]?.label ?? tag
  }
}
