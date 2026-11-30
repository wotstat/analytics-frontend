import { regionToGame } from '@/shared/game/domain/wot'
import { getArenaName } from '@/shared/i18n/i18n'
import { highlight } from '@/shared/uiKit/highlightString/highlightUtils'
import { compareNullableNumbers } from '../../../shared/table/utils/tableSorting'
import { mapBattleCountSlot, mapMetricKey, type MapMetricKey, type MapMetricSlot } from '../../metrics/catalog/mapMetrics'
import { formatMapMetricValue, formatMapWinRate, spawnBalanceDifference } from '../../metrics/formatMapMetricValue'
import type { MapLatestRow, MapMetricRow } from '../../metrics/mapStatisticsQuery'
import { mapDefaultSort, type MapSortOrder } from '../mapTableSettings'

export const mapBattleCountKey = mapMetricKey(mapBattleCountSlot)

type MetricValues = ReadonlyMap<string, ReadonlyMap<string, MapMetricRow>>

export function mapTableRow({ arenaTag, region, gameplay, day, isActual }: MapLatestRow & { isActual: boolean }) {
  return {
    rowKey: arenaTag,
    tag: arenaTag,
    name: getArenaName(arenaTag),
    game: regionToGame(region),
    gameplay,
    day,
    isActual,
  }
}

export type MapRow = ReturnType<typeof mapTableRow>

export function mapMetricNumericValue(result: MapMetricRow | undefined, key: MapMetricKey) {
  if (result?.value == null) return null
  if (key.startsWith('spawnBalance:')) return spawnBalanceDifference(result.value, result.team2WinRate)
  return key.endsWith(':delta') ? Math.abs(result.value) : result.value
}

export function formatMapTableValue(slot: MapMetricSlot, result?: MapMetricRow): string | [string, string] {
  if (slot.delta) return formatMapMetricValue(slot, mapMetricNumericValue(result, mapMetricKey(slot)))
  if (result?.value != null && result.team2WinRate != null)
    return [formatMapWinRate(result.value), formatMapWinRate(result.team2WinRate)]
  return formatMapMetricValue(slot, result?.value)
}

export function matchesMapRow(row: MapRow, values: MetricValues, search: string, minBattles: number) {
  if (minBattles > 0 && (values.get(mapBattleCountKey)?.get(row.tag)?.value ?? 0) <= minBattles) return false
  const query = search.trim()
  return !query || highlight(row.name, query).highlight.length > 0 || row.tag.toLowerCase().includes(query.toLowerCase())
}

export function normalizeMapSort(sort: MapSortOrder[], slots: readonly MapMetricSlot[]) {
  const keys = new Set(slots.map(mapMetricKey))
  const orders = sort.filter(({ key }) => key === 'name' || keys.has(key))
  if (!orders.length) return [mapDefaultSort]
  return orders.length === sort.length ? sort : orders
}

export function sortMapRows(rows: readonly MapRow[], values: MetricValues, orders: readonly MapSortOrder[], pinned?: ReadonlySet<string>) {
  const battles = orders.some(({ key }) => key !== 'name') ? values.get(mapBattleCountKey) : undefined

  return [...rows].sort((left, right) => {
    if (pinned) {
      const order = Number(pinned.has(right.tag)) - Number(pinned.has(left.tag))
      if (order) return order
    }

    for (const { key, ascending } of orders) {
      if (key === 'name') {
        const order = left.name.localeCompare(right.name, 'ru')
        if (order) return ascending ? order : -order
        continue
      }

      const results = values.get(key)
      const order = compareNullableNumbers(mapMetricNumericValue(results?.get(left.tag), key),
        mapMetricNumericValue(results?.get(right.tag), key), ascending)
      if (order) return order
    }

    const byBattles = compareNullableNumbers(battles?.get(left.tag)?.value ?? null, battles?.get(right.tag)?.value ?? null, false)
    return byBattles || left.tag.localeCompare(right.tag)
  })
}
