const mandarinRewards = `array join arrayMap(
  t -> toInt64(t.2) - toInt64(arraySum(arrayFilter(
    c -> c.1 = t.1, arrayZip(compensatedToys.currency, compensatedToys.count)
  ).2)),
  arrayFilter(t -> match(t.1, '^ny[0-9]{2}_mandarin$'), arrayZip(extra.tag, extra.count))
) as title where title > 0`

// The ny25-only materialized view cannot serve later seasons. Read existing
// event columns and use the same successful openings on both sides of each ratio.
export function mandarinQuery(where: string, comparisonWhere?: string) {
  const population = (condition: string) => `isOpenSuccess and (${condition})`
  const rewards = (condition: string) => `
    select title, count() as count
    from Event_OnLootboxOpen
    ${mandarinRewards} and ${population(condition)}
    group by title`

  const comparison = comparisonWhere ? `,
    (select sum(recordBoxCount) from Event_OnLootboxOpen where ${population(comparisonWhere)}) as comparisonCount` : ''
  const comparisonColumns = comparisonWhere ? ', total.count / nullIf(comparisonCount, 0) as other' : ''
  const comparisonJoin = comparisonWhere ? `left join (${rewards(comparisonWhere)}) as total using title` : ''
  return `
    with (select sum(recordBoxCount) from Event_OnLootboxOpen where ${population(where)}) as openingCount${comparison}
    select title, personal.count as count,
      personal.count / nullIf(openingCount, 0) as percent${comparisonColumns}
    from (${rewards(where)}) as personal
    ${comparisonJoin}
    order by title`
}
