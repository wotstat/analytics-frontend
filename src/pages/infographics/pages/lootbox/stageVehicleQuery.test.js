import { describe, expect, test } from 'bun:test'
import { availableStagesQuery, stageCoverageQuery, stageVehicleQuery } from './stageVehicleQuery'

test('requires a valid selected stage', () => {
  for (const stage of [0, -1, 1.5, NaN, Infinity, '1 or true']) {
    expect(() => stageVehicleQuery('true', stage)).toThrow('Invalid lootbox stage')
  }
})

// Set CLICKHOUSE_TEST_URL to a read-only ClickHouse endpoint to execute the real
// SQL against these inline fixtures. No production table is read or modified.
const integration = process.env.CLICKHOUSE_TEST_URL ? describe : describe.skip
integration('ClickHouse: stage and guarantee populations', () => {
  const rows = [
    { awards: ['main'] },
    {},
    { guarantee: 'threshold', awards: ['main', 'extra'] },
    { stage: 2, awards: ['main'] },
    { version: 0, stage: null, guarantee: 'unknown', status: 'unknown', awards: ['main'] },
    { status: 'batch', boxes: 2, awards: ['main'] },
    { awards: ['main'], compensation: ['main'] },
    { success: 0, awards: ['main'] },
    { guarantee: 'unknown', awards: ['main'] },
    { guarantee: 'not_applicable' },
    { boxes: 2, awards: ['main'] },
    { stage: 3, guarantee: 'threshold', awards: ['main'] },
    { stage: 4, guarantee: 'unknown', awards: ['main'] },
    { stage: 5 },
  ]
  const array = values => `cast([${values.map(value => `'test:${value}'`).join(',')}] as Array(String))`
  const fixture = rows.map(row => `select
    ${row.success ?? 1} as isOpenSuccess,
    ${row.version ?? 1} as openingContextVersion,
    ${row.stage === null ? 'cast(null as Nullable(UInt16))' : row.stage ?? 1} as lootboxStage,
    '${row.guarantee ?? 'not_reached'}' as guaranteeState,
    '${row.status ?? 'single'}' as contextStatus,
    ${row.boxes ?? 1} as recordBoxCount,
    ${array(['main'])} as guaranteeVehicleTags,
    ${array(row.awards ?? [])} as addedVehicles,
    ${array(row.compensation ?? [])} as \`compensatedVehicles.tag\`
  `).join(' union all ')

  const execute = async query => {
    const response = await fetch(process.env.CLICKHOUSE_TEST_URL, {
      method: 'POST',
      body: `with Event_OnLootboxOpen as (${fixture}) select * from (${query}) format JSON`,
    })
    const body = await response.text()
    expect(response.ok, body).toBe(true)
    return JSON.parse(body).data
  }

  test('all stage openings include thresholds and unknown guarantees for every reward group', async () => {
    const result = await execute(stageVehicleQuery('true', 1))
    const main = result.find(row => row.title === 'test:main')
    const extra = result.find(row => row.title === 'test:extra')
    expect(Number(main.count)).toBe(4)
    expect(Number(main.observations)).toBe(6)
    expect(main.percent).toBe(4 / 6)
    expect(Number(main.ordinaryCount)).toBe(2)
    expect(Number(main.ordinaryObservations)).toBe(4)
    expect(main.ordinaryPercent).toBe(0.5)
    expect(Number(main.thresholdCount)).toBe(1)
    expect(Number(main.thresholdObservations)).toBe(1)
    expect(main.thresholdPercent).toBe(1)
    expect(Number(main.unknownCount)).toBe(1)
    expect(Number(main.unknownObservations)).toBe(1)
    expect(main.unknownPercent).toBe(1)
    expect(Number(extra.count)).toBe(1)
    expect(Number(extra.observations)).toBe(6)
    expect(extra.percent).toBe(1 / 6)
    expect(Number(extra.ordinaryCount)).toBe(0)
    expect(Number(extra.ordinaryObservations)).toBe(4)
    expect(extra.ordinaryPercent).toBe(0)
    expect(Number(extra.thresholdCount)).toBe(1)
    expect(Number(extra.thresholdObservations)).toBe(1)
    expect(extra.thresholdPercent).toBe(1)
    expect(Number(extra.unknownCount)).toBe(0)
    expect(Number(extra.unknownObservations)).toBe(1)
    expect(extra.unknownPercent).toBe(0)

    for (const row of result) {
      expect(Number(row.count)).toBe(Number(row.ordinaryCount) + Number(row.thresholdCount) + Number(row.unknownCount))
      expect(Number(row.observations)).toBe(Number(row.ordinaryObservations) + Number(row.thresholdObservations) + Number(row.unknownObservations))
    }
  })

  test('separates stages and returns null only for empty guarantee strata', async () => {
    const second = await execute(stageVehicleQuery('true', 2))
    expect(second).toHaveLength(1)
    expect(Number(second[0].observations)).toBe(1)
    expect(second[0].percent).toBe(1)
    const third = await execute(stageVehicleQuery('true', 3))
    expect(third).toHaveLength(1)
    expect(Number(third[0].count)).toBe(1)
    expect(Number(third[0].observations)).toBe(1)
    expect(third[0].percent).toBe(1)
    expect(third[0].thresholdPercent).toBe(1)
    expect(Number(third[0].ordinaryCount)).toBe(0)
    expect(Number(third[0].ordinaryObservations)).toBe(0)
    expect(third[0].ordinaryPercent).toBeNull()
    expect(third[0].unknownPercent).toBeNull()

    const fourth = await execute(stageVehicleQuery('true', 4))
    expect(fourth).toHaveLength(1)
    expect(Number(fourth[0].count)).toBe(1)
    expect(Number(fourth[0].observations)).toBe(1)
    expect(fourth[0].percent).toBe(1)
    expect(fourth[0].unknownPercent).toBe(1)
    expect(fourth[0].ordinaryPercent).toBeNull()
    expect(fourth[0].thresholdPercent).toBeNull()

    const fifth = await execute(stageVehicleQuery('true', 5))
    expect(Number(fifth[0].count)).toBe(0)
    expect(Number(fifth[0].observations)).toBe(1)
    expect(fifth[0].percent).toBe(0)
    expect(fifth[0].ordinaryPercent).toBe(0)
  })

  test('coverage includes known stages with unknown guarantees and excludes legacy and batch openings', async () => {
    const coverage = await execute(stageCoverageQuery('true'))
    expect(Number(coverage[0].total)).toBe(15)
    expect(Number(coverage[0].stageKnown)).toBe(10)
    expect(Number(coverage[0].guaranteeKnown)).toBe(8)
    expect(Number(coverage[0].guaranteeUnknown)).toBe(2)
    expect(Number(coverage[0].stageUnknown)).toBe(5)
    const stages = await execute(availableStagesQuery('true'))
    expect(stages.map(row => [Number(row.stage), Number(row.count)])).toEqual([[1, 6], [2, 1], [3, 1], [4, 1], [5, 1]])
  })

  test('an empty selected population has no invented stage or reward observations', async () => {
    expect(await execute(stageVehicleQuery('false', 1))).toEqual([])
    expect(await execute(availableStagesQuery('false'))).toEqual([])
    const coverage = await execute(stageCoverageQuery('false'))
    expect(Number(coverage[0].stageKnown)).toBe(0)
    expect(Number(coverage[0].guaranteeKnown)).toBe(0)
    expect(Number(coverage[0].guaranteeUnknown)).toBe(0)
    expect(Number(coverage[0].stageUnknown)).toBe(0)
    expect(Number(coverage[0].total)).toBe(0)
  })
})
