import { crewBookName, getArtefactName, getTankName } from '@/shared/i18n/i18n'
import ingredients from '../ingredients/ingredients.json'
import rewards from '../rewards/rewards.json'

type ResourceEntry = {
  id?: string
  sortOrder: number
  kind: string
  tag: string
  variant?: string
  label: string
  description?: string
  icon: string
  overlay?: string
  source: 'ingredients' | 'rewards'
}

const trophyEquipment = [
  ['AdditionalInvisibilityDevice', 'Трофейная система выхлопа', 'additionalInvisibilityDevice.png'],
  ['AimDrives', 'Трофейные приводы наводки', 'enhancedAimDrives.png'],
  ['AimingStabilizer', 'Трофейный стабилизатор', 'aimingStabilizer.png'],
  ['CoatedOptics', 'Трофейная оптика', 'coatedOptics.png'],
  ['ExtraHealthReserve', 'Трофейная закалка', 'extraHealthReserve.png'],
  ['ImprovedConfiguration', 'Трофейные технологии защиты', 'improvedConfiguration.png'],
  ['ImprovedRotationMechanism', 'Трофейные механизмы поворота', 'improvedRotationMechanism.png'],
  ['ImprovedSights', 'Трофейный прицел', 'improvedSights.png'],
  ['ImprovedVentilation', 'Трофейная вентиляция', 'improvedVentilation.png'],
  ['TankRammer', 'Трофейный досылатель', 'rammer.png'],
  ['Turbocharger', 'Трофейный турбонагнетатель', 'turbocharger.png'],
] as const

const trophyStages = [
  { prefix: 'trophyBasic', overlay: 'trophy-basic', sortOrder: 581 },
  { prefix: 'trophyUpgraded', overlay: 'trophy-upgraded', sortOrder: 591 },
] as const

export const resourceEntries: readonly ResourceEntry[] = [
  ...ingredients.map(entry => ({ ...entry, source: 'ingredients' as const })),
  ...rewards.map(entry => ({ ...entry, source: 'rewards' as const })),
  ...trophyStages.flatMap(({ prefix, overlay, sortOrder }) => trophyEquipment.map(([tag, label, icon]) => ({
    kind: 'item', tag: prefix + tag, label, icon, overlay, sortOrder, source: 'rewards' as const,
  }))),
]

export const otherResources: Partial<Record<string, { label: string, sortOrder: number }>> = {
  xp: { label: 'Боевой опыт', sortOrder: 140 },
  tankmenXP: { label: 'Опыт экипажа', sortOrder: 160 },
  eventCoin: { label: 'Праздничные жетоны', sortOrder: 170 },
  bpcoin: { label: 'Жетоны боевого пропуска', sortOrder: 180 },
  premium: { label: 'Дни премиум аккаунта', sortOrder: 610 },
  premiumVip: { label: 'Дни премиум аккаунта VIP', sortOrder: 630 },
  slots: { label: 'Слоты в Ангаре', sortOrder: 640 },
  berths: { label: 'Койки в Казарме', sortOrder: 650 },
}

export function findResourceEntry(tag: string, kind?: string, variant?: string) {
  return resourceEntries.find(resource =>
    resource.tag === tag &&
    (kind === undefined || resource.kind === kind) &&
    (variant === undefined || (resource.variant ?? '') === variant))
}

export function resourceName(kind: string | undefined, tag: string) {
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
