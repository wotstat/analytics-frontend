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

export const recipesQuery = (region: QueryRegion) => `
SELECT
    outcomes.recipeId AS recipeId,
    CAST(outcomes.ingredients AS Array(Tuple(String, String, String, Float64, Float64, String))) AS ingredients,
    CAST(outcomes.rewards AS Array(Tuple(String, String, String, Float64, Float64, String))) AS rewards,
    outcomeRaids,
    sum(outcomeRaids) OVER (PARTITION BY outcomes.ingredients) AS totalRaids,
    CAST(outcomes.recipeStatus = 'true' AS Bool) AS isMastered,
    toUnixTimestamp64Milli(discovery.receivedAt) AS discoveredAt,
    discovery.playerName AS discoverer,
    discovery.accountDBID AS discovererId,
    discovery.baseDuration AS baseDuration
FROM
(
    SELECT
        any(source.recipeId) AS recipeId,
        ingredients,
        rewards,
        countMerge(raidCount) AS outcomeRaids,
        argMinMerge(firstReport) AS discovery,
        -- В Enum8 подтверждение имеет приоритет над false и unknown.
        max(isRecipe) AS recipeStatus
    FROM WOT.RaccoonRecipeOutcomes AS source
    WHERE region = '${region}' AND season = 'ny27' AND length(ingredients) = 3
    GROUP BY ingredients, rewards
) AS outcomes
ORDER BY discoveredAt DESC, outcomes.ingredients, outcomes.rewards
`
