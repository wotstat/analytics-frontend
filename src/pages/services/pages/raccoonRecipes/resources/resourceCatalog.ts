import { countLocalize, crewBookName, getArtefactName, getTankName } from '@/shared/i18n/i18n'
import ingredientCatalog from './ingredients/ingredients.json'
import rewardCatalog from './rewards/rewards.json'
import Modernized1 from './overlays/modernized_1.png'
import Modernized2 from './overlays/modernized_2.png'
import Modernized3 from './overlays/modernized_3.png'
import EquipmentBooster from './overlays/equipmentBooster.png'
import SkillBooster from './overlays/skillBooster.png'
import RecruitIcon from './rewards/tankman.png'

type ResourceEntry = {
  id?: string
  sortOrder: number
  kind: string
  tag: string
  variant?: string
  label: string
  icon: string
  overlay?: string
}

const resourceIcons = import.meta.glob<string>(['./ingredients/*.png', './rewards/*.png'], {
  eager: true,
  import: 'default',
})

export type ResourceOverlay =
  | { icon: string, kind: 'modernization', tier: 1 | 2 | 3 }
  | { icon: string, kind: 'directive' }

const resourceOverlays = new Map<string, ResourceOverlay>([
  ['modernized_1', { icon: Modernized1, kind: 'modernization', tier: 1 }],
  ['modernized_2', { icon: Modernized2, kind: 'modernization', tier: 2 }],
  ['modernized_3', { icon: Modernized3, kind: 'modernization', tier: 3 }],
  ['equipmentBooster', { icon: EquipmentBooster, kind: 'directive' }],
  ['skillBooster', { icon: SkillBooster, kind: 'directive' }],
])

const resources: ResourceEntry[] = [
  ...ingredientCatalog.map(({ id, sortOrder, kind, tag, variant, label, icon, overlay }) => ({
    id,
    sortOrder,
    kind,
    tag,
    variant,
    label,
    icon: resourceIcons[`./ingredients/${icon}`],
    overlay,
  })),
  ...rewardCatalog.map(({ icon, ...resource }) => ({
    ...resource,
    icon: resourceIcons[`./rewards/${icon}`] ?? resourceIcons[`./ingredients/${icon}`],
  })),
]

const resourceIdByKey = new Map(resources.map(({ id, kind, tag, variant }) => [resourceKey(kind, tag, variant), id]))

const otherResources: Partial<Record<string, { label: string, sortOrder: number }>> = {
  xp: { label: 'Боевой опыт', sortOrder: 140 },
  tankmenXP: { label: 'Опыт экипажа', sortOrder: 160 },
  eventCoin: { label: 'Праздничные жетоны', sortOrder: 170 },
  bpcoin: { label: 'Жетоны боевого пропуска', sortOrder: 180 },
  premium: { label: 'Дни премиум аккаунта', sortOrder: 610 },
  premiumVip: { label: 'Дни премиум аккаунта VIP', sortOrder: 630 },
  slots: { label: 'Слоты в Ангаре', sortOrder: 640 },
  berths: { label: 'Койки в Казарме', sortOrder: 650 },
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
  const resource = findResource(tag, kind, variant)
  const resourceKind = resource?.kind ?? kind

  return {
    label: resource?.label ?? resourceName(kind, tag),
    icon: resource?.icon ?? (resourceKind === 'recruit' ? RecruitIcon : undefined),
    vehicleName: resourceKind === 'vehicle' && tag ? getTankName(tag, true) : undefined,
    overlay: resourceOverlays.get(resource?.overlay ?? ''),
    isCurrency: resourceKind === 'currency',
    isPremiumAccount: resourceKind === 'resource' && ['premium', 'premiumPlus', 'premiumVip'].includes(tag),
    sortOrder: resource?.sortOrder ?? otherResources[tag]?.sortOrder ?? sortOrderByKind[kind ?? ''] ?? 900,
  }
}

export function getResourceCategory(
  kind: string,
  tag: string,
  { isPremiumAccount, overlay }: { isPremiumAccount: boolean, overlay?: ResourceOverlay },
) {
  if (isPremiumAccount) return 'Премиум аккаунт'
  if (kind === 'currency' && petCareTags.includes(tag)) return petCareCategory
  if (overlay?.kind === 'modernization') {
    return overlay.tier === 1 ? 'Оборудование' : `Оборудование T${overlay.tier}`
  }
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

function findResource(tag: string, kind?: string, variant?: string) {
  return resources.find(resource =>
    resource.tag === tag &&
    (kind === undefined || resource.kind === kind) &&
    (variant === undefined || (resource.variant ?? '') === variant))
}

function resourceKey(kind: string, tag: string, variant = '') {
  return `${kind}/${tag}/${variant}`
}

export function resourceFilterId(kind: string, tag: string, variant: string) {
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

function resourceName(kind: string | undefined, tag: string) {
  switch (kind) {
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
