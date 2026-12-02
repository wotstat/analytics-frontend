import { crewBookName, getArtefactName, getTankName } from '@/shared/i18n/i18n'
import ingredientCatalog from './ingredients/ingredients.json'
import rewardCatalog from './rewards/rewards.json'
import Modernized1 from './overlays/modernized_1.png'
import Modernized2 from './overlays/modernized_2.png'
import EquipmentBooster from './overlays/equipmentBooster.png'
import SkillBooster from './overlays/skillBooster.png'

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

export type ResourceFilterOption = {
  key: string
  sortOrder: number
  kind: string
  tag: string
  variant?: string
  label: string
}

type IngredientGroup = 'economy' | 'other' | 'crewBooks' | 'equipment' | 'directives'

const economyIngredientTags = new Set([
  'nyLootboxFragment',
  'xp',
  'tankmenXP',
  'recertificationForm',
  'demountKit',
])

const resourceIcons = import.meta.glob<string>(['./ingredients/*.png', './rewards/*.png'], {
  eager: true,
  import: 'default',
})

const resourceOverlays = new Map([
  ['modernized_1', { icon: Modernized1, kind: 'modernization' }],
  ['modernized_2', { icon: Modernized2, kind: 'modernization' }],
  ['equipmentBooster', { icon: EquipmentBooster, kind: 'directive' }],
  ['skillBooster', { icon: SkillBooster, kind: 'directive' }],
])

export const baseIngredientOptions = ingredientCatalog.map(({ id, sortOrder, kind, tag, variant, label }) => {
  const key = resourceKey(kind, tag, variant)
  return { id: id ?? key, sortOrder, key, kind, tag, variant, label }
})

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
    icon: resourceIcons[`./rewards/${icon}`],
  })),
]

const resourceIdByKey = new Map(resources.map(({ id, kind, tag, variant }) => [resourceKey(kind, tag, variant), id]))

const otherResources: Partial<Record<string, { label: string, sortOrder: number }>> = {
  xp: { label: 'Боевой опыт', sortOrder: 140 },
  tankmenXP: { label: 'Опыт экипажа', sortOrder: 160 },
  eventCoin: { label: 'Праздничные жетоны', sortOrder: 170 },
  bpcoin: { label: 'Жетоны боевого пропуска', sortOrder: 180 },
  premium: { label: 'Дни премиум аккаунта', sortOrder: 610 },
  premiumPlus: { label: 'Дни танкового премиум аккаунта', sortOrder: 620 },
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
  resource: 699,
}

const numberFormatter = new Intl.NumberFormat('ru-RU')

export function getResource(tag: string, kind?: string, variant?: string) {
  const resource = findResource(tag, kind, variant)

  return {
    label: resource?.label ?? resourceName(kind, tag),
    icon: resource?.icon,
    overlay: resourceOverlays.get(resource?.overlay ?? ''),
    isCurrency: (resource?.kind ?? kind) === 'currency',
    sortOrder: resource?.sortOrder ?? otherResources[tag]?.sortOrder ?? sortOrderByKind[kind ?? ''] ?? 900,
  }
}

function findResource(tag: string, kind?: string, variant?: string) {
  return resources.find(resource =>
    resource.tag === tag &&
    (kind === undefined || resource.kind === kind) &&
    (variant === undefined || (resource.variant ?? '') === variant))
}

export function groupIngredientOptions(options: readonly ResourceFilterOption[]) {
  const groups: Record<IngredientGroup, ResourceFilterOption[]> = {
    economy: [],
    other: [],
    crewBooks: [],
    equipment: [],
    directives: [],
  }
  for (const option of options)
    groups[ingredientGroup(option)].push(option)

  return [
    { key: 'resources', options: [...groups.economy, ...groups.other, ...groups.crewBooks] },
    { key: 'equipment', options: groups.equipment },
    { key: 'directives', options: groups.directives },
  ].filter(group => group.options.length > 0)
}

function ingredientGroup({ kind, tag, variant }: ResourceFilterOption): IngredientGroup {
  if (kind === 'currency' || economyIngredientTags.has(tag)) return 'economy'
  if (kind === 'crewBook') return 'crewBooks'

  const overlay = findResource(tag, kind, variant)?.overlay
  if (resourceOverlays.get(overlay ?? '')?.kind === 'modernization') return 'equipment'
  if (overlay === 'skillBooster' || (overlay === 'equipmentBooster' && tag.endsWith('BattleBooster'))) return 'directives'
  return 'other'
}

export function compareResourceOptions(a: ResourceFilterOption, b: ResourceFilterOption) {
  return a.sortOrder - b.sortOrder || a.label.localeCompare(b.label, 'ru') || a.key.localeCompare(b.key, 'en')
}

export function resourceKey(kind: string, tag: string, variant = '') {
  return `${kind}/${tag}/${variant}`
}

export function rewardFilterId(kind: string, tag: string, variant: string) {
  const id = resourceIdByKey.get(resourceKey(kind, tag, variant))
  if (id !== undefined) return id

  const parts = variant ? [kind, tag, variant] : [kind, tag]
  const slug = parts.map(part => encodeURIComponent(part).replaceAll('-', '%2D')).join('-')
  return `reward-${slug}`
}

export function formatResourceAmount(amount: string | number | undefined, isCurrency: boolean) {
  if (amount === undefined) return ''
  const text = String(amount)
  if (text === '1') return ''
  if (!/^\d+$/.test(text)) return text
  const formatted = numberFormatter.format(BigInt(text))
  return isCurrency ? formatted : `x${formatted}`
}

function resourceName(kind: string | undefined, tag: string) {
  switch (kind) {
    case 'item': return getArtefactName(tag)
    case 'crewBook': return crewBookName(tag)
    case 'vehicle': return getTankName(tag)
    case 'rentedVehicle': return `Аренда · ${getTankName(tag)}`
    case 'removedVehicle': return `Списано · ${getTankName(tag)}`
    case 'vehicleCompensation': return `Компенсация · ${getTankName(tag)}`
    case 'itemCompensation': return `Компенсация · ${tag}`
    default: return otherResources[tag]?.label ?? tag
  }
}
