export type RaidResource = [
  kind: string,
  tag: string,
  amount: string,
  time: number,
  value: number,
  variant: string,
]

export type RaidRecipe = {
  ingredients: RaidResource[]
  rewards: RaidResource[]
  outcomeRaids: number
  totalRaids: number
  discoveredAt: number
  discoverer: string
  discovererId: number
  baseDuration: number
}

const currencies = ['credits', 'gold', 'crystal', 'freeXP', 'xp', 'tankmenXP', 'eventCoin', 'equipCoin', 'bpcoin']
const resources = ['premium', 'premiumPlus', 'premiumVip', 'slots', 'berths']
const amountRewards = [
  ...currencies.map(tag => `('currency', '${tag}', toString(${tag}), 0., 0., '')`),
  ...resources.map(tag => `('resource', '${tag}', toString(${tag}), 0., 0., '')`),
  "('token', 'nyLootboxFragment', toString(lootboxFragments), 0., 0., '')",
]

const countedRewards = [
  ['currency', 'currencies', 'amount'],
  ['item', 'items', 'count'],
  ['crewBook', 'crewBooks', 'count'],
  ['lootbox', 'lootboxes', 'count'],
  ['lootboxKey', 'lootboxKeys', 'count'],
  ['recruit', 'recruits', 'count'],
  ['token', 'bonus', 'count'],
  ['entitlement', 'entitlements', 'count'],
].map(([kind, column, amount]) =>
  `arrayMap((tag, amount) -> ('${kind}', tag, toString(amount), 0., 0., ''), ${column}.tag, ${column}.${amount})`)

export const recipesQuery = `
with
  arraySort(arrayZip(
    ingredients.kind, 
    ingredients.tag, 
    arrayMap(amount -> toString(amount), ingredients.amount),
    ingredients.time, 
    ingredients.value, 
    ingredients.variant
  )) as ingredients,
  arraySort(arrayConcat(
    arrayFilter(reward -> reward.3 != '0', [${amountRewards.join(', ')}]),
    ${countedRewards.join(',\n    ')},
    arrayMap((tag, count, time, value) -> ('booster', tag, toString(count), time, value, ''), boosters.tag, boosters.count, boosters.time, boosters.value),
    arrayMap((tag, count, variant) -> ('equip', tag, toString(count), 0., 0., variant), equip.tag, equip.count, equip.variant),
    arrayMap((tag, count, value) -> ('discount', tag, toString(count), 0., value, ''), discounts.tag, discounts.count, discounts.value),
    arrayMap((tag, count, type) -> ('customization', tag, toString(count), 0., 0., type), customizations.tag, customizations.count, customizations.type),
    arrayMap(tag -> ('vehicle', tag, '1', 0., 0., ''), addedVehicles),
    arrayMap(tag -> ('removedVehicle', tag, '1', 0., 0., ''), removedVehicles),
    arrayMap((tag, rentType, rentValue) -> ('rentedVehicle', tag, rentValue, 0., 0., rentType), rentedVehicles.tag, rentedVehicles.rentType, rentedVehicles.rentValue),
    arrayFlatten(arrayMap((tag, variant, amounts) ->
      arrayMap((currency, amount) -> ('vehicleCompensation', tag, toString(amount), 0., 0., concat(toString(variant), ':', currency)),
        mapKeys(amounts), mapValues(amounts)), compensatedVehicles.tag, compensatedVehicles.variant, compensatedVehicles.amounts)),
    arrayMap((tag, amount, type, currency) -> ('itemCompensation', tag, toString(amount), 0., 0., concat(type, ':', currency)),
      compensatedItems.targetTag, compensatedItems.amount, compensatedItems.targetType, compensatedItems.currency)
  )) as rewards
select
  ingredients,
  rewards,
  count() as outcomeRaids,
  sum(outcomeRaids) over (partition by ingredients) as totalRaids,
  toUnixTimestamp64Milli(min(dateTime)) as discoveredAt,
  argMin(playerName, (dateTime, id)) as discoverer,
  argMin(accountDBID, (dateTime, id)) as discovererId,
  argMin(primaryDurationSeconds, (dateTime, id)) as baseDuration
from WOT.Event_OnRaccoonRaidReward
where region = 'CT' and gameVersion = 'rpt_1.47.0' and length(ingredients) = 3
group by ingredients, rewards
order by discoveredAt desc, ingredients, rewards
`
