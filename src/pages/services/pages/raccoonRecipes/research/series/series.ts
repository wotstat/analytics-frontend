import { key, parts, randomRank, type Index, type Part } from '../utils/catalog'
import { rankedSelection } from '../utils/rankedSelection'

function makeVariants() {
  const groups = new Map<string, Part[]>()

  function add(label: string, part: Part) {
    const group = groups.get(label) ?? []
    group.push(part)
    groups.set(label, group)
  }

  for (const part of parts) {
    add(part.tag, part)
    if (part.group) add(`${part.group} ×${part.amount}`, part)
  }

  return [...groups.values()].filter(group => group.length > 1)
}

const variants = makeVariants()
export const seriesModes = ['mastered', 'open', 'closed'] as const
export type SeriesMode = typeof seriesModes[number]

export function findSeries(index: Index, mode: SeriesMode) {
  function buildSeries(a: Part, b: Part, group: Part[]) {
    const lookup = (part: Part) => index.get(key(a.id, b.id, part.id))
    let missing = 0
    let mastered = 0
    for (const part of group) {
      const recipe = lookup(part)
      if (!recipe) missing++
      if (recipe?.mastered) mastered++
    }

    if (missing > 3 || missing * 2 > group.length) return
    if ((mode === 'closed') !== (missing === 0)) return
    if (mode !== 'open' && !mastered) return

    const items = group.map(part => ({ part, recipe: lookup(part) })).sort((x, y) => x.part.amount - y.part.amount
      || Number(!!y.recipe?.mastered) - Number(!!x.recipe?.mastered)
      || Number(!!y.recipe) - Number(!!x.recipe))

    const sameType = group[0].tag === group[1].tag
    const title = sameType ? group[0].label : `${group[0].group} ×${group[0].amount}`
    const id = ((a.id * 256 + b.id) * 256 + group[0].id) * 2 + Number(sameType)

    const weight = (1 + mastered * 8) * (group.length - missing) / group.length / (1 + missing)
    return { id, title, a, b, sameType, items, mastered, missing, weight }
  }

  const series = []
  for (let i = 0; i < parts.length; i++) {
    for (let j = i; j < parts.length; j++) {
      for (const group of variants) {
        const entry = buildSeries(parts[i], parts[j], group)
        if (entry) series.push(entry)
      }
    }
  }

  return series
}

type SeriesGroup = ReturnType<typeof findSeries>[number]

export function filterSeries(
  series: SeriesGroup[],
  matches: (a: number, b: number, c: number) => boolean,
  seed: number,
  limit: number,
) {
  const selection = rankedSelection<SeriesGroup>(limit)
  for (const group of series) {
    const { a, b, items, missing } = group
    let cheapest = Infinity
    for (const { part, recipe } of items) {
      if (missing && recipe) continue
      if (part.cost < cheapest && matches(a.id, b.id, part.id)) cheapest = part.cost
    }
    if (cheapest === Infinity) continue

    const price = a.cost + b.cost + cheapest
    const weight = group.weight / Math.sqrt(1 + price / 100000)
    selection.add(group, randomRank(seed, group.id, weight))
  }

  const { list, total } = selection.result()
  const visible = list.map(group => ({
    ...group,
    items: group.items.map(item => ({ ...item, matches: matches(group.a.id, group.b.id, item.part.id) })),
  }))
  return { list: visible, total }
}

export type Series = ReturnType<typeof filterSeries>['list'][number]
