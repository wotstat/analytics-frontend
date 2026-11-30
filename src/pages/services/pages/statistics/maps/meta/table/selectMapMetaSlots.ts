import { defaultMapColumns, mapMetricKey, mapSlotFromKey, orderMapSlots, type MapMetricKey, type MapMetricSlot } from '../../metrics/catalog/mapMetrics'
import { normalizeMapSort } from '../../table/utils/mapTableRows'
import type { MapSortOrder } from '../../table/mapTableSettings'

const priorities = new Map(defaultMapColumns.map((slot, index) => [mapMetricKey(slot), index]))

export function selectMapMetaSlots(table: { slots: readonly MapMetricSlot[], sort: MapSortOrder[] }) {
  const sort = normalizeMapSort(table.sort, table.slots)
  const required = sort.flatMap(({ key }) => key === 'name' ? [] : [key])
  const prioritized = orderMapSlots(table.slots).map(mapMetricKey).sort((left, right) =>
    (priorities.get(left) ?? defaultMapColumns.length) - (priorities.get(right) ?? defaultMapColumns.length))
  const selected = [...new Set<MapMetricKey>([...required, ...prioritized])].slice(0, 4)
  return { sort, slots: orderMapSlots(selected.map(mapSlotFromKey)) }
}
