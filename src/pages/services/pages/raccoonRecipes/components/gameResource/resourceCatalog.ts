import { crewBookName, getArtefactName, getTankName } from '@/shared/i18n/i18n'
import ingredientCatalog from './ingredients/ingredients.json'
import legendaryContainer from './rewards/ny_2027_tanks.png'
import newYearContainer from './rewards/ny_2027_big.png'
import universalBrochure from './rewards/universalBrochure.png'

type ResourceEntry = {
  id: string
  sortOrder: number
  kind: string
  tag: string
  variant?: string
  label: string
  icon: string
}

export type ResourceFilterOption = {
  key: string
  sortOrder: number
  kind: string
  tag: string
  variant?: string
  label: string
}

const ingredientIcons = import.meta.glob<string>('./ingredients/*.png', {
  eager: true,
  import: 'default',
})

export const ingredientOptions = ingredientCatalog.map(({ id, sortOrder, kind, tag, variant, label }) => ({
  id,
  sortOrder,
  key: resourceKey(kind, tag, variant),
  kind,
  tag,
  variant,
  label,
})).sort(compareResourceOptions)

const resources: ResourceEntry[] = [
  ...ingredientCatalog.map(({ id, sortOrder, kind, tag, variant, label, icon }) => ({
    id,
    sortOrder,
    kind,
    tag,
    variant,
    label,
    icon: ingredientIcons[`./ingredients/${icon}`],
  })),
  {
    id: 'legendary-container', sortOrder: 10, kind: 'lootbox', tag: 'ny_2027_tanks',
    label: 'Легендарный контейнер', icon: legendaryContainer,
  },
  {
    id: 'new-year-container', sortOrder: 20, kind: 'lootbox', tag: 'ny_2027_big',
    label: 'Новогодний контейнер', icon: newYearContainer,
  },
  {
    id: 'universal-brochure', sortOrder: 420, kind: 'crewBook', tag: 'universalBrochure',
    label: 'Универсальная брошюра', icon: universalBrochure,
  },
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
  const resource = resources.find(resource =>
    resource.tag === tag &&
    (kind === undefined || resource.kind === kind) &&
    (variant === undefined || (resource.variant ?? '') === variant))

  return {
    label: resource?.label ?? resourceName(kind, tag),
    icon: resource?.icon,
    isCurrency: (resource?.kind ?? kind) === 'currency',
    sortOrder: resource?.sortOrder ?? otherResources[tag]?.sortOrder ?? sortOrderByKind[kind ?? ''] ?? 900,
  }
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
