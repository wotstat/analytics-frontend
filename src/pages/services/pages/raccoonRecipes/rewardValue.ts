import { rewardFilterId } from './components/gameResource/resourceCatalog'
import type { RaidResource } from './data/recipesQuery'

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
    ny_2027_tanks: 1000n * silverPerGold,
    ny_2027_big: 250n * silverPerGold,
  },
  token: { nyLootboxFragment: 50n * silverPerGold },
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
  booster: 25n * silverPerGold,
  crewBook: 50n * silverPerGold,
  customization: 50n * silverPerGold,
  equip: 50n * silverPerGold,
  item: 25n * silverPerGold,
  lootbox: 250n * silverPerGold,
  lootboxKey: 25n * silverPerGold,
  recruit: 100n * silverPerGold,
  rentedVehicle: 10n * silverPerGold,
  token: silverPerGold,
  vehicle: 1000n * silverPerGold,
}

function silverPerUnit(kind: string, tag: string, variant: string) {
  if (kind === 'itemCompensation' || kind === 'vehicleCompensation') {
    const currency = variant.slice(variant.lastIndexOf(':') + 1)
    return silverPerReward.currency[currency] ?? 0n
  }
  return silverPerReward[kind]?.[tag] ?? estimatedSilverByKind[kind] ?? 0n
}

export function recipeRewardValue(outcomes: readonly RaidResource[][], selection: ReadonlySet<string>) {
  const sortByAmount = selection.size === 1
  let bestValue = 0n

  for (const outcome of outcomes) {
    let outcomeValue = 0n
    for (const [kind, tag, amount, , , variant] of outcome) {
      if (selection.size > 0 && !selection.has(rewardFilterId(kind, tag, variant))) continue
      if (!/^\d+$/.test(amount)) continue

      const count = BigInt(amount)
      outcomeValue += sortByAmount ? count : count * silverPerUnit(kind, tag, variant)
    }
    if (outcomeValue > bestValue) bestValue = outcomeValue
  }

  return bestValue
}
