type RewardQueryOptions = {
  select: string
  arrayJoin: string
  where: string
  comparisonWhere?: string
  tagProcessor?: string
  localizationQuery?: string
}

// Use the same observations for the reward count and its denominator. Unlike
// historical materialized views, this path can retain new event metadata.
export function rewardQuery({ select, arrayJoin, where, comparisonWhere, tagProcessor, localizationQuery }: RewardQueryOptions) {
  const groupBy = select.includes('tag') ? 'title, tag' : 'title'
  const tag = tagProcessor ?? 'tag'
  const population = (condition: string) => `isOpenSuccess and (${condition})`
  const rewards = (condition: string) => `
    select ${select}, count() as count
    from Event_OnLootboxOpen
    ${arrayJoin} and ${population(condition)}
    group by ${groupBy}`

  const comparison = comparisonWhere ? `,
    (select sum(recordBoxCount) from Event_OnLootboxOpen where ${population(comparisonWhere)}) as comparisonCount` : ''
  const comparisonColumns = comparisonWhere ? ', total.count / nullIf(comparisonCount, 0) as other' : ''
  const comparisonJoin = comparisonWhere ? `left join (${rewards(comparisonWhere)}) as total using title` : ''
  const result = `
    with (select sum(recordBoxCount) from Event_OnLootboxOpen where ${population(where)}) as openingCount${comparison}
    select title, ${tag} as tag, personal.count as count,
      personal.count / nullIf(openingCount, 0) as percent${comparisonColumns}
    from (${rewards(where)}) as personal
    ${comparisonJoin}
    order by title`

  if (!localizationQuery) return result
  return `select rewards.*, locale as titleName from (${result}) as rewards
    left any join (${localizationQuery}) as locales using tag`
}

export const mandarinRewards = `array join arrayMap(
  t -> toInt64(t.2) - toInt64(arraySum(arrayFilter(
    c -> c.1 = t.1, arrayZip(compensatedToys.currency, compensatedToys.count)
  ).2)),
  arrayFilter(t -> match(t.1, '^ny[0-9]{2}_mandarin$'), arrayZip(extra.tag, extra.count))
) as title where title > 0`
