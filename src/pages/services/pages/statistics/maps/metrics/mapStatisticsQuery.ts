import { DAY_CACHE } from '@/db/cache'
import { battleModeConditions } from '@/shared/game/domain/battleModes/battleModeFilter'
import { historyDayStart, historyDayString, historyPeriodStart, type HistoryStep } from '../../shared/history/period/historyStep'
import { battleStatisticsFromDay } from '../../shared/history/period/battleStatisticsDates'
import { historyRanges } from '../../shared/history/period/historyRanges'
import { DAY } from '@/shared/ui/chart/timeSeries/utils/timeSeriesTime'
import type { TableStatisticsPeriod } from '../../shared/table/statisticsPeriods'
import { battleMetricSlots } from '../../shared/battleMetrics/battleMetricCatalog'
import type { MapFilters } from '../filters/mapFilters'
import { mapBattleSlot, mapMetrics, type MapAggregation, type MapMetric, type MapMetricSlot } from './catalog/mapMetrics'

export const MAP_STATISTICS_QUERY_OPTIONS = {
  cache: DAY_CACHE,
  proxyCache: true,
  format: 'JSONCompact',
  settings: { query_cache_nondeterministic_function_handling: 'save' },
} as const

type ArenaMetric = 'battles' | 'spawnBalance' | 'duration' | 'drawRate' | 'captureRate'
const arenaMetrics: ReadonlySet<string> = new Set<ArenaMetric>(['battles', 'spawnBalance', 'duration', 'drawRate', 'captureRate'])
const capture = "stats.finishReason = 'base'"

export type MapMetricRow = { arenaTag: string, value: number | null, team2WinRate?: number | null }
export type MapHistoryTeam = 1 | 2
export type MapHistoryRow = MapMetricRow & { periodStart: string, team?: MapHistoryTeam }
export type MapLatestRow = { arenaTag: string, day: string, region: string, gameplay: string }
export type MapStatisticsPeriodRow = Pick<MapLatestRow, 'arenaTag'> & { beforeDay: string }

function list(values: readonly string[]) {
  return [...new Set(values)].sort().map(value => `'${value}'`).join(', ')
}

function vehicleFilter({ tankTags, tankTypes, tankLevels }: MapFilters) {
  if (tankTags.length) {
    const tags = list(tankTags)
    return {
      player: [`stats.tankTag in (${tags})`],
      arena: `arrayMap(tags -> hasAny(tags, [${tags}]), stats.tankTagsByTeam)`,
    }
  }

  const types = list(tankTypes)
  const levels = [...new Set(tankLevels)].sort((a, b) => a - b).join(', ')
  const player = [
    ...(types ? [`stats.tankType in (${types})`] : []),
    ...(levels ? [`stats.tankLevel in (${levels})`] : []),
  ]

  const arena = (() => {
    if (types && levels) {
      return `arrayMap((types, levels) -> arrayExists((type, level) -> has([${types}], type) and has([${levels}], level), types, levels), stats.tankTypesByTeam, stats.tankLevelsByTeam)`
    }
    if (types) return `arrayMap(types -> hasAny(types, [${types}]), stats.tankTypesByTeam)`
    if (levels) return `arrayMap(levels -> hasAny(levels, [${levels}]), stats.tankLevelsByTeam)`
    return null
  })()
  return { player, arena }
}

function isArenaMetric(metric: MapMetric): metric is ArenaMetric {
  return arenaMetrics.has(metric)
}

function mapConditions(filters: MapFilters) {
  return [
    `stats.region in (${list(filters.regions)})`,
    ...battleModeConditions([...new Set(filters.battleModes)].sort(), 'stats.'),
  ]
}

function playerDailyGrouping({ tankTags, tankTypes, tankLevels, battleModes }: MapFilters) {
  if (tankTags.length || (tankTypes.length && tankLevels.length)) return null
  if (!battleModes.length && !tankTypes.length && !tankLevels.length) return null
  // Каждый срез содержит все участия в боях. Читаем ровно один срез.
  return tankLevels.length ? 'level' : 'type'
}

export function mapLatestRowsQuery(filters: MapFilters, beforeDay: string) {
  if (!filters.regions.length) return null

  const conditions = [
    ...mapConditions(filters),
    ...vehicleFilter(filters).player,
    `stats.lastDay < toDate('${beforeDay}')`,
    'notEmpty(stats.arenaTag)',
  ]
  return `
    with argMax(
      tuple(stats.region, stats.battleGameplay),
      tuple(stats.lastDay, stats.battleGameplay = 'ctf', stats.battleGameplay, stats.region)
    ) as layout
    select stats.arenaTag as arenaTag, max(stats.lastDay) as day, layout.1 as region, layout.2 as gameplay
    from PlayerBattleLatestDays as stats
    prewhere ${conditions.join('\n      and ')}
    group by arenaTag
    order by arenaTag
  `
}

function spawnWinRate(team: '1' | '2' | 'splitTeam') {
  // size1 содержит размеры составов команд без чтения тегов техники.
  const maxTeams = 'max(arrayCount(size -> size > 0, stats.tankTagsByTeam.size1))'
  return `if(${maxTeams} > 2, NULL, countIf(stats.winnerTeam = ${team}) / count() * 100)`
}

function arenaExpression(metric: ArenaMetric, aggregation: MapAggregation, delta: boolean, byTeam: boolean) {
  switch (metric) {
    case 'battles': return 'count()'
    case 'duration': return battleMetricSlots[mapBattleSlot(metric, aggregation)].expression.sql
    case 'spawnBalance': return spawnWinRate(byTeam ? 'splitTeam' : '1')
    case 'drawRate': return 'countIf(stats.winnerTeam = 0) / count() * 100'
    case 'captureRate': {
      if (delta) {
        const rate = (team: number) => `countIf(${capture} and stats.winnerTeam = ${team} and matchingTeams[${team}]) / nullIf(countIf(matchingTeams[${team}]), 0)`
        return `(${rate(1)} - ${rate(2)}) * 100`
      }
      const win = byTeam ? 'stats.winnerTeam = splitTeam' : 'stats.winnerTeam != 0'
      return `countIf(${capture} and ${win}) / count() * 100`
    }
  }
}

function mapStatisticsQuery(filters: MapFilters, { metric, aggregation }: MapMetricSlot, requestedDelta: boolean,
  periodConditions: string[], history?: { tag: string, step: HistoryStep, byTeam: boolean }) {
  if (!filters.regions.length) return null

  const byTeam = history?.byTeam ?? false
  const delta = !byTeam && requestedDelta && mapMetrics[metric].delta === true
  const vehicles = vehicleFilter(filters)
  const conditions = [...mapConditions(filters), ...periodConditions]
  if (history) conditions.push(`stats.arenaTag = '${history.tag}'`)

  const keys = history ? 'arenaTag, periodStart' : 'arenaTag'
  const period = history && { day: 'stats.day', week: 'toMonday(stats.day)', month: 'toStartOfMonth(stats.day)' }[history.step]
  const fields = `stats.arenaTag as arenaTag${period ? `, ${period} as periodStart` : ''}`
  const teamKeys = byTeam ? `${keys}, team` : keys

  if (isArenaMetric(metric)) {
    const matchingTeams = vehicles.arena ?? (byTeam || delta
      ? 'arrayMap(tags -> notEmpty(tags), stats.tankTagsByTeam)' : null)
    // Один бой может дать вклад в обе команды. Для каждой учитывается её собственный состав.
    const split = byTeam ? '\n    array join arrayFilter(side -> matchingTeams[side], [1, 2]) as splitTeam' : ''
    const where = !byTeam && vehicles.arena ? '\n      where has(matchingTeams, 1)' : ''
    const expression = arenaExpression(metric, aggregation, delta, byTeam)
    const secondWinRate = metric === 'spawnBalance' && !byTeam ? `, ${spawnWinRate('2')} as team2WinRate` : ''
    return `
    ${matchingTeams ? `with ${matchingTeams} as matchingTeams` : ''}
    select ${fields}${byTeam ? ', splitTeam as team' : ''}, ${expression} as value${secondWinRate}
    from ArenaBattleResults as stats${split}
    prewhere ${conditions.join('\n      and ')}${where}
    group by ${teamKeys}
    order by ${teamKeys}
  `
  }

  const groupByTeam = byTeam || delta
  const dailyGrouping = playerDailyGrouping(filters)
  conditions.push(...vehicles.player)
  if (groupByTeam) conditions.push('stats.team in (1, 2)')
  if (dailyGrouping) conditions.push(`stats.tankGrouping = '${dailyGrouping}'`)

  const expression = (() => {
    if (metric === 'playerCount') {
      if (dailyGrouping) return 'uniqCombined64IfMerge(15)(stats.playersState)'
      return 'uniqIf(tuple(stats.region, stats.participantId), stats.participantId != 0)'
    }
    const slot = battleMetricSlots[mapBattleSlot(metric, aggregation)]
    return dailyGrouping ? slot.expression.dailySql : slot.expression.sql
  })()
  const grouped = `
    select ${fields}${groupByTeam ? ', stats.team as team' : ''}, ${expression} as value
    from ${dailyGrouping ? 'PlayerBattleDailyStatisticsByArena' : 'PlayerBattleResults'} as stats
    prewhere ${conditions.join('\n      and ')}
    group by ${groupByTeam ? `${keys}, team` : keys}`

  if (!delta) return `${grouped}\n    order by ${teamKeys}`

  return `
    select ${keys}, maxOrNullIf(value, team = 1) - maxOrNullIf(value, team = 2) as value
    from (${grouped})
    group by ${keys}
    order by ${keys}
  `
}

export function mapColumnQuery(filters: MapFilters, days: TableStatisticsPeriod, rows: readonly MapStatisticsPeriodRow[],
  slot: MapMetricSlot, delta: boolean) {
  if (!rows.length) return null

  const periods = new Map<string, string[]>()
  for (const { arenaTag, beforeDay } of rows) {
    const tags = periods.get(beforeDay) ?? []
    tags.push(arenaTag)
    periods.set(beforeDay, tags)
  }

  const months = new Set<string>()
  const windows = [...periods].sort(([left], [right]) => left.localeCompare(right)).map(([beforeDay, tags]) => {
    const until = historyDayStart(beforeDay)
    const from = historyDayString(until - days * DAY)
    for (let offset = 1; offset <= days; offset++) {
      months.add(historyDayString(until - offset * DAY).slice(0, 7).replace('-', ''))
    }
    return `stats.day >= toDate('${from}') and stats.day < toDate('${beforeDay}') and stats.arenaTag in (${list(tags)})`
  })
  if (windows.length === 1) return mapStatisticsQuery(filters, slot, delta, windows)
  const conditions = [
    `toYYYYMM(stats.day) in (${[...months].sort().join(', ')})`,
    `(${windows.map(window => `(${window})`).join('\n      or ')})`,
  ]
  return mapStatisticsQuery(filters, slot, delta, conditions)
}

export function mapHistoryQueries(filters: MapFilters, tag: string, beforeDay: string, step: HistoryStep,
  slot: MapMetricSlot, delta: boolean, byTeam = false, fromDay = mapMetrics[slot.metric].historyFromDay) {
  const firstDay = fromDay ?? historyPeriodStart(battleStatisticsFromDay, step)
  return historyRanges(beforeDay, step).reverse().flatMap(({ from, until, cache }) => {
    const start = from === null || from < firstDay ? firstDay : from
    if (start >= until) return []
    const conditions = [`stats.day >= toDate('${start}')`, `stats.day < toDate('${until}')`]
    const sql = mapStatisticsQuery(filters, slot, delta, conditions, { tag, step, byTeam })
    return sql ? [{ sql, cache }] : []
  })
}
