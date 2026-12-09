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

export type RaidRecipeGroup = {
  region: QueryRegion
  recipeId: string
  ingredients: RaidResource[]
  hasMastered: boolean
  totalRaids: number
  outcomes: [
    rewards: RaidResource[],
    outcomeRaids: number,
    discoveredAt: number,
    discoverer: string,
    discovererId: number,
    baseDuration: number,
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
  settings: { max_execution_time: 10, max_rows_to_read: '100000' },
} as const

export function expandRaidRecipeGroups(groups: readonly RaidRecipeGroup[]): RaidRecipe[] {
  const rows = groups.flatMap(({ outcomes, hasMastered, ...recipe }) => outcomes.map(
    ([rewards, outcomeRaids, discoveredAt, discoverer, discovererId, baseDuration]) => ({
      ...recipe, rewards, outcomeRaids, isMastered: hasMastered, discoveredAt, discoverer, discovererId, baseDuration,
    }),
  ))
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

export function recipeGroupsQuery(region?: QueryRegion, scope: RecipeMode | { recipeId: string } = 'all') {
  const conditions = [`season = '${recipeSeason}'`]
  if (region) conditions.push(`region = '${region}'`)
  if (typeof scope === 'object') conditions.push(`recipeId = ${sqlString(scope.recipeId)}`)
  else if (scope === 'recommended') conditions.push(recommendationCandidates)
  else if (scope !== 'all') conditions.push(verifiedCandidates)

  return `
SELECT
    region,
    recipeId,
    CAST(recipes.ingredients AS ${resourceTupleArray}) AS ingredients,
    hasMastered,
    totalRaids,
    arrayMap(outcome -> tuple(
        CAST(outcome.rewards AS ${resourceTupleArray}),
        outcome.outcomeRaids,
        toUnixTimestamp64Milli(outcome.discoveredAt),
        outcome.discoverer,
        outcome.discovererId,
        outcome.baseDuration
    ), recipes.outcomes) AS outcomes
FROM WOT.RaccoonRecipes AS recipes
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
FROM WOT.RaccoonRecipes
ARRAY JOIN arrayConcat(
    arrayMap(resource -> ('ingredients', resource.kind, resource.tag, resource.amount, resource.variant), ingredients),
    arrayMap(resource -> ('rewards', resource.kind, resource.tag, resource.amount, resource.variant),
        arrayFlatten(arrayMap(outcome -> outcome.rewards, outcomes)))
) AS resource
WHERE region = '${region}' AND season = '${recipeSeason}'
`
