import { defineParams } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { arrayParam } from '@/shared/uiKit/queryStorage/params'
import { defaultSlots, type Slot } from '../../metrics/catalog/vehicleMetrics'
import { slotSerializer } from '../../metrics/utils/slotSerializer'
import { defaultTableStatisticsPeriod, statisticsPeriodSerializer } from '../../../shared/table/statisticsPeriods'
import type { SortOrder } from '../utils/useVehicleSorting'
import { sortOrderSerializer } from '../utils/sortOrderSerializer'

const defaultSortOrders: SortOrder[] = [{ key: 'battles', ascending: false }]

const columnsParam = arrayParam(slotSerializer, defaultSlots, { label: 'columns', key: 'vehicles.table.columns', priority: 10 })
const sortParam = arrayParam(sortOrderSerializer(slotSerializer), defaultSortOrders, { key: 'vehicles.table.sort', priority: 5 })

export const vehicleTableSettingsParams = defineParams({
  period: { ...statisticsPeriodSerializer, default: defaultTableStatisticsPeriod, key: 'vehicles.table.period', priority: 20 },
  slots: {
    ...columnsParam,
    serialize: (slots: Slot[]) => columnsParam.serialize(slots.length ? slots : defaultSlots),
  },
  sort: {
    ...sortParam,
    serialize: (orders: SortOrder[]) => sortParam.serialize(orders.length ? orders : defaultSortOrders),
  },
})
