import { matchesResource, splitFilterOptionKey } from '../../utils/resourceSelection'
import type { RaidResource } from '../../utils/recipesQuery'

const silverPerGold = 400n
const silverPerComponent = silverPerGold

// Оценки в серебре позволяют сравнивать награды без округления дробного золота.
const silverPerReward: Record<string, Record<string, bigint>> = {
  currency: {
    credits: 1n,
    gold: silverPerGold,
    crystal: 5n * silverPerGold,
    equipCoin: silverPerComponent,
    freeXP: silverPerGold / 25n,
    xp: 4n,
    tankmenXP: 4n,
    eventCoin: silverPerGold,
    bpcoin: 10n * silverPerGold,
  },
  lootbox: {
    ny_2027_tanks: 3000n * silverPerGold,
    ny_2027_big: 250n * silverPerGold,
  },
  token: { nyLootboxFragment: 3000n * silverPerGold },
  equip: {
    demountKit: 10n * silverPerGold,
    recertificationForm: 200n * silverPerGold,
  },
  item: {
    xpDirectivesBattleBooster1: 10_000n,
    improvedConfigurationBattleBooster: 10_000n,
    modernizedAimDrivesAimingStabilizer1: 100n * silverPerComponent,
    modernizedTurbochargerRotationMechanism1: 100n * silverPerComponent,
  },
  resource: {
    premium: 250n * silverPerGold,
    premiumPlus: 250n * silverPerGold,
    premiumVip: 500n * silverPerGold,
    slots: 300n * silverPerGold,
    berths: 50n * silverPerGold,
  },
}

const estimatedSilverByKind: Record<string, bigint> = {
  booster: 50n * silverPerGold,
  crewBook: 100n * silverPerGold,
  customization: 50n * silverPerGold,
  equip: 50n * silverPerGold,
  item: 25n * silverPerGold,
  lootbox: 250n * silverPerGold,
  lootboxKey: 25n * silverPerGold,
  recruit: 3000n * silverPerGold,
  rentedVehicle: 10n * silverPerGold,
  token: silverPerGold,
  vehicle: 10000n * silverPerGold,
}

function resourceValueInSilver(kind: string, tag: string, variant: string, amount: bigint) {
  if (kind === 'itemCompensation' || kind === 'vehicleCompensation') {
    const currency = variant.slice(variant.lastIndexOf(':') + 1)
    return amount * (silverPerReward.currency[currency] ?? 0n)
  }
  // Трёхдневный пакет танкового премиума стоит 650 золота.
  if (kind === 'resource' && tag === 'premiumPlus' && amount === 3n) return 650n * silverPerGold

  return amount * (silverPerReward[kind]?.[tag] ?? estimatedSilverByKind[kind] ?? 0n)
}

function parseAmount(amount: string) {
  return /^\d+$/.test(amount) ? BigInt(amount) : 0n
}

export function recipeIngredientCost(ingredients: readonly RaidResource[]) {
  let cost = 0n
  for (const [kind, tag, amount, , , variant] of ingredients) {
    const value = resourceValueInSilver(kind, tag, variant, parseAmount(amount))
    if (value === 0n) return 0n
    cost += value
  }
  return cost
}

export function recipeRewardValue(rewards: readonly RaidResource[], selection: ReadonlySet<string>, { inSilver = false } = {}) {
  const sortByAmount = !inSilver && new Set([...selection].map(key => splitFilterOptionKey(key).id)).size === 1
  let value = 0n

  for (const reward of rewards) {
    if (selection.size > 0 && !matchesResource(selection, reward)) continue
    const [kind, tag, amount, , , variant] = reward
    const count = parseAmount(amount)
    value += sortByAmount ? count : resourceValueInSilver(kind, tag, variant, count)
  }

  return value
}
