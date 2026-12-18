import { recipeRewardValue } from '../../recipes/sort/rewardValue'
import type { RaidResource } from '../../utils/recipesQuery'
import { byId, key, parts, randomRank, type Index, type Part, type Recipe } from '../utils/catalog'
import { rankedSelection } from '../utils/rankedSelection'

export const goals = {
  all: 'Всё ценное', gold: 'Золото', crystal: 'Боны', credits: 'Серебро', freeXP: 'Свободный опыт',
  equipCoin: 'Компоненты', vehicle: 'Техника', lootbox: 'Контейнеры',
}
export type Goal = keyof typeof goals

export const sections = {
  unknown: 'Новые комбинации',
  similar: 'Похожие на освоенные',
  partial: 'Неизвестные рецепты',
  hidden: 'Скрытые награды',
}
export type Section = keyof typeof sections

function wanted([kind, tag, amount]: RaidResource, goal: Goal) {
  if (goal === 'vehicle') return kind === 'vehicle' || kind === 'rentedVehicle'
  if (goal === 'lootbox') return kind === 'lootbox' || tag === 'nyLootboxFragment'
  if (goal !== 'all') return tag === goal
  return ['gold', 'crystal', 'equipCoin'].includes(tag)
    || (tag === 'credits' && Number(amount) >= 500000)
    || (tag === 'freeXP' && Number(amount) >= 10000)
}

type Drop = { reward: RaidResource, chance: number }
const emptySelection = new Set<string>()

function poolKey(part: Part) {
  // Обычные инструкции одинакового номинала дают одинаковые наборы наград.
  if (part.resource[0] === 'item' && part.tag.endsWith('BattleBooster')) return 128 + part.amount
  return part.id
}

function profiles(index: Index, goal: Goal) {
  const pools = new Map<number, Recipe[]>()

  for (const part of parts) {
    const source = index.get(key(part.id, part.id, part.id))
    if (!source || source.mastered) continue

    const id = poolKey(part)
    const pool = pools.get(id) ?? []
    pool.push(source)
    pools.set(id, pool)
  }

  return parts.map(part => {
    const outcomes = pools.get(poolKey(part))?.flatMap(row => row.outcomes) ?? []
    const total = outcomes.reduce((sum, [, count]) => sum + count, 0)

    const drops: Drop[] = []
    let chance = 0
    let value = 0
    for (const [rewards, count] of outcomes) {
      if (!count || rewards.length !== 1 || !wanted(rewards[0], goal)) continue

      const probability = count / total / 3
      drops.push({ reward: rewards[0], chance: probability })
      chance += probability
      value += Number(recipeRewardValue(rewards, emptySelection)) * probability
    }

    return { ...part, total, drops, chance, value, pool: poolKey(part) }
  })
}

type Profile = ReturnType<typeof profiles>[number]
export type Candidate = {
  id: number
  ingredients: Profile[]
  known?: Recipe
  example?: Recipe
}

export function predictedDrops({ ingredients }: Candidate) {
  const drops = new Map<string, Drop>()
  for (const { drops: pool } of ingredients) {
    for (const { reward, chance } of pool) {
      const id = reward.join('/')
      drops.set(id, { reward, chance: (drops.get(id)?.chance ?? 0) + chance })
    }
  }

  return [...drops.values()].sort((a, b) => b.chance - a.chance)
}

// Разворачиваем только соседей освоенных рецептов, чтобы не сравнивать строки для каждой тройки.
function analogues(index: Index, goal: Goal) {
  const examples = new Map<number, Recipe>()
  const quantities = (part: Part) => parts.filter(item => item.tag === part.tag)

  for (const recipe of index.values()) {
    if (!recipe.mastered) continue
    if (goal !== 'all' && !recipe.outcomes.some(([rewards]) => rewards.some(r => wanted(r, goal)))) continue

    const [a, b, c] = recipe.ids.map(id => byId.get(id)!)
    function add(x: Part, y: Part, z: Part) {
      const id = key(x.id, y.id, z.id)
      const other = examples.get(id)
      if (!other || recipe.raids > other.raids) examples.set(id, recipe)
    }

    for (const x of quantities(a)) {
      for (const y of quantities(b)) {
        for (const z of quantities(c)) add(x, y, z)
      }
    }

    for (const [x, y, z] of [[a, b, c], [a, c, b], [b, c, a]]) {
      if (!z.group) continue
      for (const item of parts) {
        if (item.group === z.group && item.amount === z.amount) add(x, y, item)
      }
    }
  }

  return examples
}

function candidateSection(
  known: Recipe | undefined,
  example: Recipe | undefined,
  chance: number,
  forecast: boolean,
  goal: Goal,
): Section | undefined {
  if (example) return 'similar'
  if (!(chance > 0)) return
  if (!known) return forecast ? 'unknown' : 'partial'
  if (!forecast || known.outcomes.some(([rewards]) => rewards.some(r => wanted(r, goal)))) return
  if (Math.pow(1 - chance, known.raids) > 0.05) return 'hidden'
}

type Candidates = {
  ids: number[]
  weights: number[]
  candidate: (id: number) => Candidate
}

export function search(index: Index, goal: Goal) {
  const items = profiles(index, goal)
  const examples = analogues(index, goal)
  const profilesById = new Map(items.map(item => [item.id, item]))

  // Для полного каталога храним только ключи троек и веса. Карточки собираем после отбора.
  function candidate(id: number): Candidate {
    const known = index.get(id)
    const ingredients = [id >>> 16, id >>> 8 & 255, id & 255].map(part => profilesById.get(part)!)
    return { id, ingredients, known, example: known ? undefined : examples.get(id) }
  }

  const section = (): Candidates => ({ ids: [], weights: [], candidate })
  const result: Record<Section, Candidates> = {
    similar: section(), unknown: section(), hidden: section(), partial: section(),
  }

  const pairCounts = new Uint16Array(65536)
  for (const { ids: [a, b, c] } of index.values()) {
    pairCounts[a * 256 + b]++
    if (b !== c) pairCounts[a * 256 + c]++
    if (a !== b) pairCounts[b * 256 + c]++
  }

  function addCandidate(a: Profile, b: Profile, c: Profile) {
    const id = key(a.id, b.id, c.id)
    const known = index.get(id)
    if (known?.mastered) return

    const example = known ? undefined : examples.get(id)
    const chance = a.chance + b.chance + c.chance
    const forecast = Boolean(a.total && b.total && c.total && chance > 0)
    const section = candidateSection(known, example, chance, forecast, goal)
    if (!section) return

    const cost = a.cost + b.cost + c.cost
    const costPenalty = Math.sqrt(1 + cost / 100000)
    let weight = 1 / costPenalty
    if (section === 'unknown' || section === 'hidden') {
      const coverage = pairCounts[a.id * 256 + b.id] + pairCounts[a.id * 256 + c.id] + pairCounts[b.id * 256 + c.id]
      const value = a.value + b.value + c.value
      // Даже редкий исход получает ненулевой вес. Не даём дорогим джекпотам занять всю выдачу.
      const benefit = 0.25 + Math.min(5, value / (cost + 10000))
      weight = (0.05 + chance) * benefit / (1 + coverage / 100) / costPenalty
    }

    result[section].ids.push(id)
    result[section].weights.push(weight)
  }

  for (let i = 0; i < items.length; i++) {
    for (let j = i; j < items.length; j++) {
      for (let k = j; k < items.length; k++) addCandidate(items[i], items[j], items[k])
    }
  }

  return result
}

export function shuffleCandidates({ ids, weights, candidate }: Candidates, seed: number) {
  const ranks = new Float64Array(ids.length)
  for (let i = 0; i < ids.length; i++) ranks[i] = randomRank(seed, ids[i], weights[i])
  return { ids, ranks, candidate }
}

export function filterCandidates(
  { ids, ranks, candidate }: ReturnType<typeof shuffleCandidates>,
  matches: (a: number, b: number, c: number) => boolean,
  limit: number,
) {
  const selection = rankedSelection<number>(limit, id => {
    const { ingredients: [a, b, c], example } = candidate(id)
    return example?.recipeId ?? key(a.pool, b.pool, c.pool)
  })

  for (let i = 0; i < ids.length; i++) {
    const id = ids[i]
    if (matches(id >>> 16, id >>> 8 & 255, id & 255)) selection.add(id, ranks[i])
  }
  const { list, total } = selection.result()
  return { list: list.map(candidate), total }
}
