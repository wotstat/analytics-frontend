import { seriesColor } from '@/shared/ui/chart/legend/seriesColors'
import type { RaidResource } from '../../../utils/recipesQuery'

// Для валют первый оттенок взят из игровых стилей Gameface или иконки ресурса.
const currencyColors = new Map<string, readonly string[]>([
  ['gold', ['#fecc88', '#f4a44b', '#ffe4a8', '#c98c44']],
  ['credits', ['#c5cccc', '#8e9ba8', '#e4eef7', '#9cbbc1', '#9693b2', '#b4cbe0']],
  ['crystal', ['#baccbf', '#77b9a2', '#d2e8b3', '#60adbc']],
  ['freeXP', ['#ecca9d', '#db9a79', '#ffe7cc', '#ccad81']],
  ['equipCoin', ['#d5be91', '#b7a56f', '#e6d9b3', '#b39670']],
  ['xp', ['#dce0e0', '#adb9c4']],
  ['tankmenXP', ['#acd384', '#76b884']],
  ['nyrfood', ['#e16d52', '#fb9c87']],
  ['nyrfun', ['#c19a71', '#efc99a']],
  ['nyractiv', ['#7baaeb', '#8fdbed']],
])

const rewardColors = new Map<string, readonly string[]>([
  ['vehicle', ['#ecc463', '#f6e1a3', '#d38d49']],
  ['lootbox', ['#ed8480', '#e9b880', '#eea6c2']],
  ['crewBook', ['#9fc17a', '#79aa68', '#c7d790', '#88bdab']],
  ['equip', ['#ba98f1', '#9774ce', '#d3b5f6', '#a8a2eb']],
  ['booster', ['#6bafe6', '#87d7e8', '#7498ee', '#9bccff']],
  ['item', ['#db9bbc', '#ae8edf', '#e8b4db', '#b870ab']],
  ['customization', ['#ef8a9d', '#c8788a', '#e8abc8']],
  ['recruit', ['#f2ae83', '#dc8f76', '#fcd0a5']],
  ['resource', ['#d0b183', '#c4926e', '#eece9e']],
  ['token', ['#f293ac', '#d978a5', '#f4b4c3']],
])

function colorsForRewards(rewards: readonly RaidResource[]) {
  const specialReward = rewards.find(([kind]) => kind === 'vehicle' || kind === 'lootbox')
  if (specialReward) return rewardColors.get(specialReward[0])

  for (const [kind, tag] of rewards) {
    if (kind !== 'currency') continue
    const palette = currencyColors.get(tag)
    if (palette) return palette
  }
  return rewards.map(([kind]) => rewardColors.get(kind)).find(palette => palette !== undefined)
}

export function outcomeColors(outcomes: readonly (readonly RaidResource[])[]) {
  const used = new Set<string>()
  let fallbackIndex = 0

  return outcomes.map(rewards => {
    const palette = colorsForRewards(rewards)
    const color = palette?.find(shade => !used.has(shade)) ?? seriesColor(fallbackIndex++)
    used.add(color)
    return color
  })
}
