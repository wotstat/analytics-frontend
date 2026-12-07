import type { QueryRegion } from '@/shared/game/domain/region/regions'

export const recipeSeason = 'ny27'

export type RaidResource = [
  kind: string,
  tag: string,
  amount: string,
  time: number,
  value: number,
  variant: string,
]

export type RaidRecipe = {
  region: QueryRegion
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

export function prepareRaidRecipes(rows: readonly RaidRecipe[]): RaidRecipe[] {
  const key = ({ region, recipeId }: RaidRecipe) => `${region}/${recipeId}`
  const masteredTotals = new Map<string, number>()

  for (const row of rows) {
    if (!row.isMastered) continue
    const recipeKey = key(row)
    masteredTotals.set(recipeKey, (masteredTotals.get(recipeKey) ?? 0) + row.outcomeRaids)
  }

  return rows.flatMap(row => {
    const totalRaids = masteredTotals.get(key(row))
    if (totalRaids === undefined) return [row]
    // Повторные походы после исчерпания лимита рецепта дают случайные награды.
    if (!row.isMastered) return []
    return [{ ...row, totalRaids }]
  })
}

export const recipesQueryOptions = {
  cache: { ttl: 60 },
  proxyCache: true,
  format: 'JSONCompact',
  settings: { max_execution_time: 10, max_rows_to_read: '100000' },
} as const

export const recipesQuery = (region?: QueryRegion) => `
SELECT
    region,
    recipeId,
    CAST(ingredients AS Array(Tuple(String, String, String, Float64, Float64, String))) AS ingredients,
    CAST(rewards AS Array(Tuple(String, String, String, Float64, Float64, String))) AS rewards,
    outcomeRaids,
    totalRaids,
    isMastered,
    toUnixTimestamp64Milli(discoveredAt) AS discoveredAt,
    discoverer,
    discovererId,
    baseDuration
FROM WOT.RaccoonRecipeOutcomesCombined
WHERE season = '${recipeSeason}'${region ? ` AND region = '${region}'` : ''}
ORDER BY discoveredAt DESC, ingredients, rewards
`
