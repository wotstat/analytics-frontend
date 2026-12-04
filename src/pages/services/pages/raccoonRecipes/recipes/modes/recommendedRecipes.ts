import type { RaidRecipe, RaidResource } from '../../utils/recipesQuery'

type ResourceIdentity = readonly [kind: string, tag: string, amount: string, variant?: string]

const demountKit = ['equip', 'demountKit', '1', 'common'] as const
const retrainingForms = ['equip', 'recertificationForm', '10'] as const

const recommendations = [
  {
    ingredients: [demountKit, demountKit, demountKit],
    rewards: [['customization', '#vehicle_customization:NY27_Decal_08_147/name', '1', 'projectionDecal']],
  },
  {
    ingredients: [
      ['item', 'fireFightingBattleBooster', '1'],
      ['item', 'lastEffortBattleBooster', '1'],
      ['item', 'rancorousBattleBooster', '1'],
    ],
    rewards: [['customization', '#vehicle_customization:NY27_Decal_07_147/name', '1', 'projectionDecal']],
  },
  {
    ingredients: [retrainingForms, retrainingForms, retrainingForms],
    rewards: [['currency', 'freeXP', '100000']],
  },
  {
    ingredients: [
      ['currency', 'crystal', '250'],
      ['currency', 'freeXP', '50000'],
      ['currency', 'gold', '2000'],
    ],
    rewards: [['token', 'nyLootboxFragment', '1']],
  },
] satisfies { ingredients: readonly ResourceIdentity[], rewards: readonly ResourceIdentity[] }[]

function recipeKey({ ingredients, rewards }: { ingredients: readonly ResourceIdentity[], rewards: readonly ResourceIdentity[] }) {
  const resourceKeys = (resources: readonly ResourceIdentity[]) => resources
    .map(([kind, tag, amount, variant = '']) => JSON.stringify([kind, tag, amount, variant]))
    .sort()

  return JSON.stringify([resourceKeys(ingredients), resourceKeys(rewards)])
}

const recommendedKeys = new Set(recommendations.map(recipeKey))

export function isRecommendedRecipe({ ingredients, rewards }: RaidRecipe) {
  const identity = ([kind, tag, amount, , , variant]: RaidResource): ResourceIdentity => [kind, tag, amount, variant]
  return recommendedKeys.has(recipeKey({ ingredients: ingredients.map(identity), rewards: rewards.map(identity) }))
}
