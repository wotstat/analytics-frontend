import ingredientCatalog from '../../resources/ingredients/ingredients.json'
import type { RaidRecipe, RaidResource } from '../../utils/recipesQuery'

type ResourceIdentity = readonly [kind: string, tag: string, amount: string, variant?: string]

const demountKit = ['equip', 'demountKit', '1', 'common'] as const
const retrainingForms = ['equip', 'recertificationForm', '10'] as const
const freeAndCrewXpBoosters = ['booster', 'booster_free_xp_and_crew_xp', '10'] as const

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
    ingredients: [freeAndCrewXpBoosters, freeAndCrewXpBoosters, freeAndCrewXpBoosters],
    rewards: [['currency', 'freeXP', '60000']],
  },
  {
    ingredients: [
      ['currency', 'crystal', '250'],
      ['currency', 'freeXP', '50000'],
      ['currency', 'gold', '2000'],
    ],
    rewards: [['token', 'nyLootboxFragment', '1']],
  },
  {
    ingredients: [
      ['currency', 'gold', '5000'],
      ['currency', 'credits', '250000'],
      ['currency', 'freeXP', '50000'],
    ],
    rewards: [['vehicle', 'ussr:R115_IS-3_auto', '1']],
  },
  {
    ingredients: [
      ['currency', 'crystal', '1000'],
      ['currency', 'freeXP', '150000'],
      ['currency', 'gold', '5000'],
    ],
    rewards: [['vehicle', 'uk:GB101_FV1066_Senlac', '1']],
  },
  {
    ingredients: [
      ['currency', 'gold', '50'],
      ['equip', 'recertificationForm', '3'],
      ['crewBook', 'brochure:ussr', '5'],
    ],
    rewards: [['recruit', 'ny27_celeb_b_2', '1']],
  },
  {
    ingredients: [
      ['currency', 'gold', '50'],
      ['crewBook', 'brochure:ussr', '5'],
      retrainingForms,
    ],
    rewards: [['recruit', 'ny27_celeb_g_2', '1']],
  },
  {
    ingredients: [
      ['currency', 'crystal', '25'],
      ['currency', 'freeXP', '7500'],
      ['equip', 'demountKit', '10', 'common'],
    ],
    rewards: [['currency', 'crystal', '200']],
  },
  {
    ingredients: [
      ['currency', 'crystal', '25'],
      ['currency', 'freeXP', '250'],
      ['equip', 'demountKit', '10', 'common'],
    ],
    rewards: [['currency', 'crystal', '100']],
  },
] satisfies { ingredients: readonly ResourceIdentity[], rewards: readonly ResourceIdentity[] }[]

function recipeKey({ ingredients, rewards }: { ingredients: readonly ResourceIdentity[], rewards: readonly ResourceIdentity[] }) {
  const resourceKeys = (resources: readonly ResourceIdentity[]) => resources
    .map(([kind, tag, amount, variant = '']) => JSON.stringify([kind, tag, amount, variant]))
    .sort()

  return JSON.stringify([resourceKeys(ingredients), resourceKeys(rewards)])
}

const recommendedKeys = new Set(recommendations.map(recipeKey))

export const equipmentUpgradeTiers = [2, 3] as const

const upgradeTierByIngredient = new Map(equipmentUpgradeTiers.flatMap(tier => ingredientCatalog
  .filter(resource => resource.overlay === `modernized_${tier - 1}`)
  .map(({ tag }) => [tag, tier] as const)))

export function isRecommendedRecipe({ ingredients, rewards }: RaidRecipe) {
  const identity = ([kind, tag, amount, , , variant]: RaidResource): ResourceIdentity => [kind, tag, amount, variant]
  return recommendedKeys.has(recipeKey({ ingredients: ingredients.map(identity), rewards: rewards.map(identity) }))
}

export function equipmentUpgradeTier({ ingredients, rewards }: RaidRecipe) {
  if (ingredients.length !== 3 || rewards.length !== 1) return

  const [rewardKind, rewardTag, rewardAmount, , , rewardVariant] = rewards[0]
  if (rewardKind !== 'item' || rewardAmount !== '1' || rewardVariant) return

  const tag = ingredients[0][1]
  const tier = upgradeTierByIngredient.get(tag)
  if (tier === undefined || rewardTag !== `${tag.slice(0, -1)}${tier}`) return

  const matchingIngredients = ingredients.every(([kind, ingredientTag, amount, , , variant]) =>
    kind === 'item' && ingredientTag === tag && amount === '1' && !variant)
  if (matchingIngredients) return tier
}
