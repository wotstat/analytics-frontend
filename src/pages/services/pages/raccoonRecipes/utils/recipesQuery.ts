import type { QueryRegion } from '@/shared/game/domain/region/regions'
import { verifiedMixedRewardMinRaids, verifiedSameRewardMinRaids, type RecipeMode } from '../recipes/modes/recipeModes'
import {
  crewAndCustomizationRewardKinds, equipmentRecommendationRewardTags, manualRecommendationIngredients, vehicleRewardKinds,
} from '../recipes/modes/recommendedRecipes'

export const recipeSeason = 'ny27'
const resourceTupleArray = 'Array(Tuple(String, String, String, Float64, Float64, String))'

export type RaidResource = [
  kind: string,
  tag: string,
  amount: string,
  time: number,
  value: number,
  variant: string,
]

export type RecipeChanceSample = {
  raids: number
  total: number
}

export type RecipeChanceChange = {
  changedAt: number
  confirmed: boolean
  before: RecipeChanceSample
  after: RecipeChanceSample
}

export type RaidRecipe = {
  region: QueryRegion
  recipeId: string
  ingredients: RaidResource[]
  rewards: RaidResource[]
  outcomeRaids: number
  totalRaids: number
  chance: RecipeChanceSample
  chanceChange?: RecipeChanceChange
  isMastered: boolean
  discoveredAt: number
  discoverer: string
  discovererId: number
  baseDuration: number
}

export type RaidRecipeGroup = {
  region: QueryRegion
  recipeId: string
  ingredients: RaidResource[]
  hasMastered: boolean
  totalRaids: number
  chanceChangedAt: number
  chanceChangeConfirmed: boolean
  chanceBeforeTotal: number
  chanceAfterTotal: number
  chanceTotalRaidsSinceChange: number
  outcomes: [
    rewards: RaidResource[],
    outcomeRaids: number,
    discoveredAt: number,
    discoverer: string,
    discovererId: number,
    baseDuration: number,
    chanceOutcomeRaids: number,
    beforeRaids: number,
    afterRaids: number,
  ][]
}

export type RecipeFilterResource = {
  source: 'ingredients' | 'rewards'
  kind: string
  tag: string
  amount: string
  variant: string
}

export const recipesQueryOptions = {
  cache: { ttl: 60 },
  proxyCache: true,
  format: 'JSONCompact',
  settings: { max_execution_time: 10 },
} as const

export function expandRaidRecipeGroups(groups: readonly RaidRecipeGroup[]): RaidRecipe[] {
  const rows = groups.flatMap(group => {
    const { region, recipeId, ingredients, hasMastered, totalRaids } = group
    const recipe = { region, recipeId, ingredients, totalRaids, isMastered: hasMastered }
    const chanceTotal = group.chanceTotalRaidsSinceChange || totalRaids

    return group.outcomes.map(([
      rewards, outcomeRaids, discoveredAt, discoverer, discovererId, baseDuration,
      chanceOutcomeRaids, beforeRaids, afterRaids,
    ]) => {
      const outcome = {
        ...recipe, rewards, outcomeRaids, discoveredAt, discoverer, discovererId, baseDuration,
        chance: { raids: chanceOutcomeRaids, total: chanceTotal },
      }
      if (!group.chanceChangedAt) return outcome

      return {
        ...outcome,
        chanceChange: {
          changedAt: group.chanceChangedAt,
          confirmed: group.chanceChangeConfirmed,
          before: { raids: beforeRaids, total: group.chanceBeforeTotal },
          after: { raids: afterRaids, total: group.chanceAfterTotal },
        },
      }
    })
  })

  // Группы и исходы уже упорядочены по ингредиентам и наградам для совпадающих дат.
  return rows.sort((a, b) => b.discoveredAt - a.discoveredAt)
}

function sqlString(value: string) {
  return `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`
}

const recommendedRewardKinds = [...vehicleRewardKinds, ...crewAndCustomizationRewardKinds].map(sqlString).join(', ')
const recommendedEquipment = equipmentRecommendationRewardTags.map(sqlString).join(', ')
const manualIngredients = manualRecommendationIngredients.map(ingredients => {
  const tuples = ingredients.map(([kind, tag, amount, variant = '']) =>
    `(${[kind, tag, amount, variant].map(sqlString).join(', ')})`)
  return `arraySort([${tuples.join(', ')}])`
}).join(', ')

// Достаточно одного подходящего исхода, чтобы отдать весь рецепт. Точный отбор рекомендаций остаётся во Vue.
const recommendationCandidates = `(
    arrayExists(outcome -> arrayExists(reward -> has([${recommendedRewardKinds}], reward.kind)
        OR (reward.kind = 'item' AND has([${recommendedEquipment}], reward.tag)), outcome.rewards), recipes.outcomes)
    OR has([${manualIngredients}], arraySort(arrayMap(ingredient ->
        (ingredient.kind, ingredient.tag, ingredient.amount, ingredient.variant), recipes.ingredients)))
)`

const verifiedCandidates = `(
    hasMastered
    OR hasVehicleReward
    OR totalRaids >= if(outcomeCount = 1, ${verifiedSameRewardMinRaids}, ${verifiedMixedRewardMinRaids})
)`

type RecipeScope = Exclude<RecipeMode, 'favorites'> | { recipeIds: readonly string[] }

export function recipeGroupsQuery(region?: QueryRegion, scope: RecipeScope = 'all') {
  const seasonConditions = [`season = '${recipeSeason}'`]
  if (region) seasonConditions.push(`region = '${region}'`)

  const conditions = [...seasonConditions]
  if (typeof scope === 'object') conditions.push(`recipeId IN [${scope.recipeIds.map(sqlString).join(', ')}]`)
  else if (scope === 'recommended') conditions.push(recommendationCandidates)
  else if (scope === 'changed') conditions.push('change.changedAt > 0')
  else if (scope !== 'all') conditions.push(verifiedCandidates)

  return `
WITH arrayMap(outcome -> outcome.rewards, change.outcomes) AS changedRewards
SELECT
    region,
    recipeId,
    CAST(recipes.ingredients AS ${resourceTupleArray}) AS ingredients,
    hasMastered,
    totalRaids,
    change.changedAt AS chanceChangedAt,
    change.confirmed AS chanceChangeConfirmed,
    change.beforeTotal AS chanceBeforeTotal,
    change.afterTotal AS chanceAfterTotal,
    change.confirmedTotal AS chanceTotalRaidsSinceChange,
    arrayMap((outcome, changeIdx) -> tuple(
        CAST(outcome.rewards AS ${resourceTupleArray}),
        outcome.outcomeRaids,
        toUnixTimestamp64Milli(outcome.discoveredAt),
        outcome.discoverer,
        outcome.discovererId,
        outcome.baseDuration,
        if(change.confirmedTotal > 0, change.outcomes[changeIdx].confirmedRaids, outcome.outcomeRaids),
        change.outcomes[changeIdx].beforeRaids,
        change.outcomes[changeIdx].afterRaids
    ), recipes.outcomes, arrayMap(outcome -> indexOf(changedRewards, CAST(outcome.rewards AS ${resourceTupleArray})),
        recipes.outcomes)) AS outcomes
FROM RaccoonRecipes.RaccoonRecipes AS recipes
LEFT ANY JOIN
(
    SELECT region, season, entry.recipeId AS recipeId, entry.changedAt AS changedAt, entry.confirmed AS confirmed,
        entry.beforeTotal AS beforeTotal, entry.afterTotal AS afterTotal, entry.confirmedTotal AS confirmedTotal,
        entry.outcomes AS outcomes
    FROM
    (
        SELECT region, season, changes
        FROM RaccoonRecipes.ChangeSnapshots FINAL
        WHERE ${seasonConditions.join(' AND ')}
    )
    ARRAY JOIN changes AS entry
) AS change USING (region, season, recipeId)
WHERE ${conditions.join(' AND ')}
ORDER BY ingredients
`
}

export const recipeFilterResourcesQuery = (region: QueryRegion) => `
SELECT DISTINCT
    resource.1 AS source,
    resource.2 AS kind,
    resource.3 AS tag,
    resource.4 AS amount,
    resource.5 AS variant
FROM RaccoonRecipes.RaccoonRecipes
ARRAY JOIN arrayConcat(
    arrayMap(resource -> ('ingredients', resource.kind, resource.tag, resource.amount, resource.variant), ingredients),
    arrayMap(resource -> ('rewards', resource.kind, resource.tag, resource.amount, resource.variant),
        arrayFlatten(arrayMap(outcome -> outcome.rewards, outcomes)))
) AS resource
WHERE region = '${region}' AND season = '${recipeSeason}'
`
