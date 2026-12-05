import ingredients from '../ingredients/ingredients.json'
import rewards from '../rewards/rewards.json'

type ResourceEntry = {
  id?: string
  sortOrder: number
  kind: string
  tag: string
  variant?: string
  label: string
  icon: string
  overlay?: string
  source: 'ingredients' | 'rewards'
}

export const resourceEntries: readonly ResourceEntry[] = [
  ...ingredients.map(entry => ({ ...entry, source: 'ingredients' as const })),
  ...rewards.map(entry => ({ ...entry, source: 'rewards' as const })),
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
