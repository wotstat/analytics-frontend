import type { QueryRegion } from '@/shared/game/domain/region/regions'
import { readRecipeId } from '../../../utils/recipeUrl'
import { recipeSeason, type RaidResource } from '../../../utils/recipesQuery'

export type RaidOutcomeHistory = {
  rewards: RaidResource[]
  raidsByDay: Record<string, number>
}

export function recipeOutcomeHistoryQuery(recipeId: string, region: QueryRegion) {
  if (!readRecipeId(recipeId)) return null
  return `
SELECT
    CAST(rewards AS Array(Tuple(String, String, String, Float64, Float64, String))) AS rewards,
    raidsByDay
FROM RaccoonRecipes.RaccoonRecipeOutcomesCombined
WHERE region = '${region}' AND season = '${recipeSeason}' AND recipeId = '${recipeId}'
QUALIFY isMastered OR NOT max(isMastered) OVER ()
ORDER BY outcomeRaids DESC, rewards
`
}
