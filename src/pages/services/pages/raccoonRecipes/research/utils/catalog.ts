import ingredients from '../../resources/ingredients/ingredients.json'
import { formatRecipeResource } from '../../resources/resourceCatalog'
import { formatRaidDurationRange } from '../../recipes/utils/recipeFormatting'
import { recipeIngredientCost } from '../../recipes/sort/rewardValue'
import { recipeSeason, type RaidResource } from '../../utils/recipesQuery'
import { matchesResource, splitResourceSelection } from '../../utils/resourceSelection'
import type { IngredientSlots } from '../../filters/matchIngredients'

function variants(item: typeof ingredients[number]) {
  if (item.overlay === 'skillBooster') return 'Инструкции для экипажа'
  if (item.tag.endsWith('DirectivesBattleBooster1')) return 'Инструкции на доходность'
  if (item.overlay === 'equipmentBooster') return 'Инструкции для оборудования'
  if (item.kind === 'booster') return 'Личные резервы'
  if (item.kind === 'crewBook') return 'Учебные материалы'
  if (item.overlay === 'modernized_1') return 'Оборудование Т1'
  if (item.overlay === 'modernized_2') return 'Оборудование Т2'
}

export const parts = ingredients.flatMap(item => item.options.map(({ amount, componentId }) => {
  const resource: RaidResource = [item.kind, item.tag, String(amount), item.time ?? 0, item.value ?? 0, item.variant ?? '']
  return {
    id: componentId, tag: item.tag, amount, label: item.label, group: variants(item), resource,
    quantity: formatRecipeResource(resource).quantity,
    cost: Number(recipeIngredientCost([resource])),
  }
})).sort((a, b) => a.id - b.id)

export type Part = typeof parts[number]
export type Recipe = {
  recipeId: string
  firstSeen: number
  ids: number[]
  mastered: boolean
  raids: number
  outcomes: [rewards: RaidResource[], raidsSinceRebalance: number, raids: number, baseDuration: number][]
}

// Одна строка на комбинацию. Для прогноза берём только полные дни после ребаланса 9 декабря.
const keys = parts.map(({ resource: [kind, tag, amount, , , variant] }) => `'${kind}/${tag}/${amount}/${variant}'`)
export const researchQuery = `
SELECT recipeId,
    toUnixTimestamp(arrayMin(o -> o.discoveredAt, recipes.outcomes)) AS firstSeen,
    arraySort(arrayMap(i -> transform(concat(i.kind, '/', i.tag, '/', i.amount, '/', i.variant),
        [${keys}], [${parts.map(part => part.id)}], 0), ingredients)) AS ids,
    hasMastered AS mastered,
    totalRaids AS raids,
    arrayReverseSort(o -> o.3, arrayMap(o -> (
        CAST(o.rewards AS Array(Tuple(String, String, String, Float64, Float64, String))),
        o.raidsSinceRebalance,
        o.outcomeRaids,
        o.baseDuration
    ), recipes.outcomes)) AS outcomes
FROM RaccoonRecipes.RaccoonRecipes AS recipes
WHERE region = 'RU' AND season = '${recipeSeason}'
`

export const byId = new Map(parts.map(part => [part.id, part]))

// componentId помещается в байт. Порядок тройки значения не имеет.
export function key(a: number, b: number, c: number) {
  const min = Math.min(a, b, c)
  const max = Math.max(a, b, c)
  return min * 65536 + (a + b + c - min - max) * 256 + max
}

export function indexRecipes(rows: Recipe[]) {
  const index = new Map<number, Recipe>()
  for (const row of rows) {
    const [a, b, c] = row.ids
    if (a && b && c) index.set(key(a, b, c), row)
  }
  return index
}

export type Index = ReturnType<typeof indexRecipes>

export function durationRange(min: number, max: number) {
  if (max < min) return ''
  return formatRaidDurationRange(min, max, min % 3600 || max % 3600 ? 'seconds' : 'hours')
}

export function recipeDuration(recipe: Recipe) {
  const times = recipe.outcomes.map(outcome => outcome[3]).filter(time => time > 0)
  return durationRange(Math.min(...times), Math.max(...times))
}

export function ordinaryRaidDuration(index: Index) {
  let min = Infinity
  let max = 0

  for (const recipe of index.values()) {
    if (recipe.mastered) continue
    for (const [, , , time] of recipe.outcomes) {
      if (!(time > 0)) continue
      min = Math.min(min, time)
      max = Math.max(max, time)
    }
  }

  return durationRange(min, max)
}

// Сопоставляем выбор с каталогом один раз до обхода всех 215 820 троек.
// Исключённый ингредиент допустим, только если его явно выбрали в другом слоте.
export function ingredientFilter(slots: IngredientSlots) {
  if (slots.every(slot => !slot.size)) return () => true

  const selections = slots.map(splitResourceSelection)
  const masks: number[] = []
  for (const { id, resource } of parts) {
    const excluded = selections.some(slot => matchesResource(slot.excluded, resource))
    masks[id] = selections.reduce((mask, { included, excluded: except }, i) => {
      if (!included.size) return excluded ? mask : mask | (1 << i)
      if (!matchesResource(included, resource) || matchesResource(except, resource)) return mask
      return mask | (1 << i)
    }, 0)
  }

  return (a: number, b: number, c: number) => {
    // Для трёх ячеек достаточно шести возможных перестановок.
    const x = masks[a]
    const y = masks[b]
    const z = masks[c]
    return Boolean(
      (x & 1 && ((y & 2 && z & 4) || (y & 4 && z & 2)))
      || (y & 1 && ((x & 2 && z & 4) || (x & 4 && z & 2)))
      || (z & 1 && ((x & 2 && y & 4) || (x & 4 && y & 2))),
    )
  }
}

export function randomRank(seed: number, id: number, weight: number) {
  // Устойчивый взвешенный порядок без повторений до следующего перемешивания.
  let n = id ^ seed
  n = Math.imul(n ^ n >>> 16, 0x7feb352d)
  n = Math.imul(n ^ n >>> 15, 0x846ca68b)
  n ^= n >>> 16
  return -Math.log(((n >>> 0) + 1) / 4294967297) / weight
}
