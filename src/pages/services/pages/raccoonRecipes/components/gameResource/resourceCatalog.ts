import { crewBookName, getArtefactName, getTankName } from '@/shared/i18n/i18n'
import ingredientCatalog from './ingredients/ingredients.json'
import legendaryContainer from './rewards/ny_2027_tanks.png'
import newYearContainer from './rewards/ny_2027_big.png'
import universalBrochure from './rewards/universalBrochure.png'

type ResourceEntry = {
  id: string
  kind: string
  tag: string
  variant?: string
  label: string
  icon: string
}

export type ResourceFilterOption = {
  key: string
  kind: string
  tag: string
  variant?: string
  label: string
}

const ingredientIcons = import.meta.glob<string>('./ingredients/*.png', {
  eager: true,
  import: 'default',
})

export const ingredientOptions = ingredientCatalog.map(({ id, kind, tag, variant, label }) => ({
  id,
  key: resourceKey(kind, tag, variant),
  kind,
  tag,
  variant,
  label,
}))

const resources: ResourceEntry[] = [
  ...ingredientCatalog.map(({ id, kind, tag, variant, label, icon }) => ({
    id,
    kind,
    tag,
    variant,
    label,
    icon: ingredientIcons[`./ingredients/${icon}`],
  })),
  { id: 'legendary-container', kind: 'lootbox', tag: 'ny_2027_tanks', label: 'Легендарный контейнер', icon: legendaryContainer },
  { id: 'new-year-container', kind: 'lootbox', tag: 'ny_2027_big', label: 'Новогодний контейнер', icon: newYearContainer },
  { id: 'universal-brochure', kind: 'crewBook', tag: 'universalBrochure', label: 'Универсальная брошюра', icon: universalBrochure },
]

const resourceIdByKey = new Map(resources.map(({ id, kind, tag, variant }) => [resourceKey(kind, tag, variant), id]))

const resourceNames: Record<string, string> = {
  xp: 'Боевой опыт',
  tankmenXP: 'Опыт экипажа',
  eventCoin: 'Праздничные жетоны',
  bpcoin: 'Жетоны боевого пропуска',
  premium: 'Дни премиум аккаунта',
  premiumPlus: 'Дни танкового премиум аккаунта',
  premiumVip: 'Дни премиум аккаунта VIP',
  slots: 'Слоты в Ангаре',
  berths: 'Койки в Казарме',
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
  }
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
    default: return resourceNames[tag] ?? tag
  }
}
