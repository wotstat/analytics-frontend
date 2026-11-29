import type { ComposableTableSort } from '@/shared/ui/composableTable/types'
import { arrayParam, booleanParam, oneOfParam, stringParam } from '@/shared/uiKit/queryStorage/params'
import type { Serializer } from '@/shared/uiKit/queryStorage/serializers/types'
import { defaultTableStatisticsPeriod, statisticsPeriodSerializer } from '../../shared/table/statisticsPeriods'
import { battleThresholds, type BattleThreshold } from '../../shared/table/filters/battleThresholds'
import { defaultMapColumns, mapMetricKey, mapSlotFromKey, type MapMetricKey } from '../metrics/catalog/mapMetrics'
import { mapSlotSerializer } from '../metrics/mapSlotSerializer'

export type MapSortOrder = ComposableTableSort<'name' | MapMetricKey>
export type MapTableFilters = { onlyActual: boolean, minBattles: BattleThreshold }

export const defaultMapTableFilters: MapTableFilters = { onlyActual: true, minBattles: 100 }

const sortSerializer: Serializer<MapSortOrder> = {
  serialize: ({ key, ascending }) => {
    const raw = key === 'name' ? key : mapSlotSerializer.serialize(mapSlotFromKey(key))
    return ascending ? `${raw}-asc` : raw
  },
  deserialize: raw => {
    const key = raw.replace(/-asc$/, '')
    return { key: key === 'name' ? 'name' : mapMetricKey(mapSlotSerializer.deserialize(key)), ascending: raw.endsWith('-asc') }
  },
}

export const mapDefaultSort = { key: 'name', ascending: true } as const satisfies MapSortOrder

export const mapTableSettingsParams = {
  search: stringParam('', { key: 'maps.search', debounce: 150 }),
  onlyActual: booleanParam(defaultMapTableFilters.onlyActual, { label: 'only-actual', key: 'maps.table.onlyActual' }),
  minBattles: oneOfParam(battleThresholds, defaultMapTableFilters.minBattles, { label: 'min-battles', key: 'maps.table.minBattles' }),
  period: { ...statisticsPeriodSerializer, default: defaultTableStatisticsPeriod, key: 'maps.table.period' },
  slots: arrayParam(mapSlotSerializer, defaultMapColumns, { label: 'columns', key: 'maps.table.columns' }),
  sort: arrayParam(sortSerializer, [mapDefaultSort], { key: 'maps.table.sort' }),
}
