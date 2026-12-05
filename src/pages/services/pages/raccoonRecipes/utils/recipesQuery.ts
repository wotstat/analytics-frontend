import type { QueryRegion } from '@/shared/game/domain/region/regions'

export type RaidResource = [
  kind: string,
  tag: string,
  amount: string,
  time: number,
  value: number,
  variant: string,
]

export type RaidRecipe = {
  recipeId: string
  ingredients: RaidResource[]
  rewards: RaidResource[]
  outcomeRaids: number
  totalRaids: number
  isMastered: boolean
  discoveredAt: number
  discoverer: string
  discovererId: number
  baseDuration: number
}

export const recipesQueryOptions = {
  cache: { ttl: 60 },
  proxyCache: true,
  format: 'JSONCompact',
  settings: { max_execution_time: 10, max_rows_to_read: '100000' },
} as const

export const recipesQuery = (region?: QueryRegion) => `
SELECT
    outcomes.region AS region,
    outcomes.recipeId AS recipeId,
    CAST(outcomes.ingredients AS Array(Tuple(String, String, String, Float64, Float64, String))) AS ingredients,
    CAST(outcomes.normalizedRewards AS Array(Tuple(String, String, String, Float64, Float64, String))) AS rewards,
    outcomeRaids,
    sum(outcomeRaids) OVER (PARTITION BY outcomes.region, outcomes.ingredients) AS totalRaids,
    CAST(outcomes.recipeStatus = 'true' AS Bool) AS isMastered,
    toUnixTimestamp64Milli(discovery.receivedAt) AS discoveredAt,
    discovery.playerName AS discoverer,
    discovery.accountDBID AS discovererId,
    discovery.baseDuration AS baseDuration
FROM
(
    WITH
        arrayFilter(reward -> reward.kind = 'vehicleCompensation' AND startsWith(reward.variant, 'normal:')
            AND notEmpty(reward.tag), source.rewards) AS vehicleCompensations,
        arrayDistinct(arrayMap(reward -> substring(reward.variant, 8), vehicleCompensations)) AS compensationCurrencies,
        arrayDistinct(arrayMap(reward -> reward.tag, vehicleCompensations)) AS compensatedTankTags,
        arrayMap(tag -> ('vehicle', tag, '1', 0., 0., ''),
            arrayFilter(tag -> NOT arrayExists(reward -> reward.kind = 'vehicle' AND reward.tag = tag, source.rewards),
                compensatedTankTags)) AS compensatedTanks,
        currency -> arraySum(reward -> if(reward.kind = 'currency' AND reward.tag = currency,
            toInt128OrZero(reward.amount), 0), source.rewards) AS creditedAmount,
        currency -> arraySum(reward -> if(reward.variant = concat('normal:', currency),
            toInt128OrZero(reward.amount), 0), vehicleCompensations) AS compensationAmount,
        -- Компенсация может уже входить в начисленную валюту. Отдельную награду сверх компенсации сохраняем.
        arrayMap(currency -> ('currency', currency, toString(if(creditedAmount(currency) >= compensationAmount(currency),
            creditedAmount(currency) - compensationAmount(currency), creditedAmount(currency))), 0., 0., ''),
            compensationCurrencies) AS currencyRemainders
    SELECT
        any(source.recipeId) AS recipeId,
        region,
        ingredients,
        if(empty(vehicleCompensations), source.rewards, arraySort(arrayConcat(
            arrayFilter(reward -> NOT has(vehicleCompensations, reward)
                AND NOT (reward.kind = 'currency' AND has(compensationCurrencies, reward.tag)), source.rewards),
            arrayFilter(reward -> reward.3 != '0', currencyRemainders),
            compensatedTanks
        ))) AS normalizedRewards,
        countMerge(raidCount) AS outcomeRaids,
        argMinMerge(firstReport) AS discovery,
        -- В Enum8 подтверждение имеет приоритет над false и unknown.
        max(isRecipe) AS recipeStatus
    FROM WOT.RaccoonRecipeOutcomes AS source
    WHERE season = 'ny27' AND length(ingredients) = 3${region ? ` AND region = '${region}'` : ''}
    GROUP BY region, ingredients, normalizedRewards
) AS outcomes
ORDER BY discoveredAt DESC, outcomes.ingredients, outcomes.normalizedRewards
`
