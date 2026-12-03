import { describe, expect, test } from 'bun:test'
import { mandarinRewards, rewardQuery } from './rewardQuery'

const options = {
  select: 'title',
  arrayJoin: mandarinRewards,
  tagProcessor: 'title',
  where: "region = 'RU'",
}

describe('Lootbox reward observations', () => {
  test('applies successful-opening and population filters to both sides of each ratio', () => {
    const sql = rewardQuery({ ...options, comparisonWhere: "region = 'EU'" })
    expect(sql.match(/isOpenSuccess and \(region = 'RU'\)/g)).toHaveLength(2)
    expect(sql.match(/isOpenSuccess and \(region = 'EU'\)/g)).toHaveLength(2)
    expect(sql).not.toContain('_mv')
    expect(sql).toContain('nullIf(openingCount, 0)')
  })

  test('omits a comparison unless requested', () => {
    const sql = rewardQuery(options)
    expect(sql).not.toContain('comparisonCount')
    expect(sql).not.toContain(' as other')
  })
})

// Optional read-only integration test. The query contains only anonymous inline
// fixtures, creates no tables and never reads production event rows.
const clickhouseUrl = process.env.CLICKHOUSE_TEST_URL
const integration = clickhouseUrl ? test : test.skip

integration('ClickHouse: all mandarin seasons, compensation, failures and comparison use consistent denominators', async () => {
  const rows = [
    ['RU', 1, 'ny27_mandarin', 250, '', []],
    ['RU', 1, 'ny25_mandarin', 250, '', []],
    ['RU', 1, 'ny27_mandarin', 500, 'ny27_mandarin', [500]],
    ['RU', 0, 'ny27_mandarin', 250, '', []],
    ['RU', 1, 'unrelated', 250, '', []],
    ['RU', 1, 'ny27_mandarin', 750, 'ny27_mandarin', [500]],
    ['RU', 1, 'ny27_mandarin', 1000, 'ny27_mandarin', [500, 250]],
    ['RU', 1, 'ny27_mandarin', 250, 'ny27_mandarin', [500]],
    ['EU', 1, 'ny27_mandarin', 250, '', []],
    ['EU', 1, 'unrelated', 250, '', []],
  ]
  const fixture = rows.map(([region, success, token, amount, compensation, compensationAmounts]) => `
    select '${region}' as region, ${success} as isOpenSuccess, 1 as recordBoxCount,
      ['${token}'] as \`extra.tag\`, [${amount}] as \`extra.count\`,
      cast([${compensationAmounts.map(() => `'${compensation}'`).join(',')}] as Array(String)) as \`compensatedToys.currency\`,
      cast([${compensationAmounts.join(',')}] as Array(UInt32)) as \`compensatedToys.count\`
  `).join(' union all ')
  const query = `with Event_OnLootboxOpen as (${fixture})
    select * from (${rewardQuery({ ...options, comparisonWhere: "region = 'EU'" })}) format JSON`
  const response = await fetch(clickhouseUrl, { method: 'POST', body: query })
  const body = await response.text()
  expect(response.ok, body).toBe(true)
  const result = JSON.parse(body).data
  expect(result).toHaveLength(1)
  expect(Number(result[0].title)).toBe(250)
  expect(Number(result[0].count)).toBe(4)
  expect(result[0].percent).toBe(4 / 7)
  expect(result[0].other).toBe(0.5)
})
