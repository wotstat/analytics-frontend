import ingredientCatalog from '../../resources/ingredients/ingredients.json'
import rewardCatalog from '../../resources/rewards/rewards.json'
import type { RaidRecipe, RaidResource } from '../../utils/recipesQuery'

type ResourceIdentity = readonly [kind: string, tag: string, amount: string, variant?: string]

type ManualRecommendationSection = 'fragments' | 'equipment' | 'other'
export type RecommendationSection = 'vehicles' | 'crewAndCustomization' | ManualRecommendationSection

const lootboxFragment = ['token', 'nyLootboxFragment', '1'] as const

const recommendations = [
  {
    section: 'fragments',
    ingredients: [
      ['currency', 'crystal', '250'],
      ['currency', 'freeXP', '50000'],
      ['currency', 'gold', '2000'],
    ],
    rewards: [lootboxFragment],
  },
  {
    section: 'fragments',
    ingredients: [
      ['currency', 'crystal', '250'],
      ['currency', 'freeXP', '150000'],
      ['currency', 'gold', '5000'],
    ],
    rewards: [lootboxFragment],
  },
  {
    section: 'other',
    ingredients: [
      ['currency', 'crystal', '25'],
      ['currency', 'freeXP', '7500'],
      ['equip', 'demountKit', '10', 'common'],
    ],
    rewards: [['currency', 'crystal', '200']],
  },
  {
    section: 'other',
    ingredients: [
      ['currency', 'crystal', '25'],
      ['currency', 'freeXP', '250'],
      ['equip', 'demountKit', '10', 'common'],
    ],
    rewards: [['currency', 'crystal', '100']],
  },
  {
    section: 'other',
    ingredients: [
      ['currency', 'crystal', '250'],
      ['currency', 'freeXP', '7500'],
      ['item', 'improvedSightsBattleBooster', '5'],
    ],
    rewards: [['currency', 'crystal', '500']],
  },
  {
    section: 'other',
    ingredients: [
      ['currency', 'credits', '50000'],
      ['currency', 'gold', '250'],
      ['booster', 'booster_xp', '10'],
    ],
    rewards: [['currency', 'freeXP', '50000']],
  },
  {
    section: 'other',
    ingredients: [
      ['currency', 'crystal', '25'],
      ['currency', 'freeXP', '7500'],
      lootboxFragment,
    ],
  },
] satisfies {
  section: ManualRecommendationSection
  ingredients: readonly ResourceIdentity[]
  rewards?: readonly ResourceIdentity[]
}[]

function recipeKey({ ingredients, rewards }: { ingredients: readonly ResourceIdentity[], rewards?: readonly ResourceIdentity[] }) {
  const resourceKeys = (resources: readonly ResourceIdentity[]) => resources
    .map(([kind, tag, amount, variant = '']) => JSON.stringify([kind, tag, amount, variant]))
    .sort()

  return JSON.stringify([resourceKeys(ingredients), rewards && resourceKeys(rewards)])
}

const manualSections = new Map(recommendations.map(recipe => [recipeKey(recipe), recipe.section] as const))
export const manualRecommendationIngredients = recommendations.map(recipe => recipe.ingredients)
export const vehicleRewardKinds: readonly string[] = ['vehicle', 'rentedVehicle']
export const crewAndCustomizationRewardKinds: readonly string[] = ['recruit', 'customization']

const equipmentUpgradeTiers = [2, 3] as const

const upgradeByIngredient = new Map(equipmentUpgradeTiers.flatMap(tier => ingredientCatalog
  .filter(resource => resource.overlay === `modernized_${tier - 1}`)
  .map(({ tag }) => [tag, { tier, rewardTag: `${tag.slice(0, -1)}${tier}` }] as const)))

const deluxeByBoosterTag = new Map<string, string>(rewardCatalog
  .filter(resource => resource.kind === 'item' && resource.overlay === 'deluxe')
  .map(({ tag }) => {
    const equipment = tag.replace(/^deluxe?([A-Z])/, (_, initial: string) => initial.toLowerCase())
    return [`${equipment}BattleBooster`, tag] as const
  }))

export const equipmentRecommendationRewardTags = [
  ...[...upgradeByIngredient.values()].map(({ rewardTag }) => rewardTag),
  ...deluxeByBoosterTag.values(),
]

export const equipmentRecipeGroups = [
  ...equipmentUpgradeTiers.map(tier => ({
    key: `equipment-upgrade-${tier}`,
    heading: `Улучшение до T${tier}`,
    getVariant: (recipe: RaidRecipe) => equipmentUpgradeTier(recipe) === tier ? recipe : undefined,
  })),
  {
    key: 'deluxe-equipment',
    heading: 'Боновое',
    getVariant: deluxeEquipmentVariant,
  },
]

export function isEquipmentRecommendation(recipe: RaidRecipe) {
  return equipmentRecipeGroups.some(group => group.getVariant(recipe) !== undefined)
}

export function hasVehicleReward({ rewards }: RaidRecipe) {
  return rewards.some(([kind]) => vehicleRewardKinds.includes(kind))
}

export function recommendationSection(recipe: RaidRecipe): RecommendationSection | undefined {
  const { ingredients, rewards } = recipe
  if (hasVehicleReward(recipe)) return 'vehicles'
  if (rewards.some(([kind]) => crewAndCustomizationRewardKinds.includes(kind))) return 'crewAndCustomization'

  const identity = ([kind, tag, amount, , , variant]: RaidResource): ResourceIdentity => [kind, tag, amount, variant]
  const ingredientIdentities = ingredients.map(identity)
  return manualSections.get(recipeKey({ ingredients: ingredientIdentities, rewards: rewards.map(identity) }))
    ?? manualSections.get(recipeKey({ ingredients: ingredientIdentities }))
}

export function equipmentUpgradeTier({ ingredients, rewards }: RaidRecipe) {
  if (ingredients.length !== 3 || rewards.length !== 1) return

  const [rewardKind, rewardTag, rewardAmount, , , rewardVariant] = rewards[0]
  if (rewardKind !== 'item' || rewardAmount !== '1' || rewardVariant) return

  const tag = ingredients[0][1]
  const upgrade = upgradeByIngredient.get(tag)
  if (!upgrade || rewardTag !== upgrade.rewardTag) return

  const matchingIngredients = ingredients.every(([kind, ingredientTag, amount, , , variant]) =>
    kind === 'item' && ingredientTag === tag && amount === '1' && !variant)
  if (matchingIngredients) return upgrade.tier
}

function deluxeEquipmentVariant(recipe: RaidRecipe) {
  const { ingredients, rewards } = recipe
  if (ingredients.length !== 3 || rewards.length !== 1) return

  const [rewardKind, rewardTag, rewardAmount, , , rewardVariant] = rewards[0]
  if (rewardKind !== 'item' || rewardAmount !== '1' || rewardVariant) return

  const booster = ingredients.find(([kind, tag, amount, , , variant]) =>
    kind === 'item' && amount === '100' && !variant && deluxeByBoosterTag.get(tag) === rewardTag)
  if (!booster) return

  const credits = ingredients.find(([kind, tag, amount, , , variant]) =>
    kind === 'currency' && tag === 'credits' && amount === '2000000' && !variant)
  const bonds = ingredients.find(([kind, tag, amount, , , variant]) =>
    kind === 'currency' && tag === 'crystal' && amount === '1000' && !variant)
  if (credits && bonds) return { ...recipe, ingredients: [credits, bonds, booster] }
}
