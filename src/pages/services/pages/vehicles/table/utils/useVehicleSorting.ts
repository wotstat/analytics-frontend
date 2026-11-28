import { watch, type Ref } from 'vue'
import { vehicleTypes } from '@/shared/game/domain/vehicles/types'
import { compareNullableNumbers, toggleTableSort } from '../../../shared/table/utils/tableSorting'
import type { Slot } from '../../metrics/catalog/vehicleMetrics'
import type { VehicleStatisticsRow } from '../../shared/types'
import type { VehicleGrouping } from '../../shared/vehicleGrouping'
import { vehicleName } from '../../shared/vehicleName'

export type SortKey = Slot | 'name' | 'tankLevel' | 'tankType'
export type SortOrder = { key: SortKey, ascending: boolean }

const typeOrder = new Map<string, number>(vehicleTypes.map((type, index) => [type, vehicleTypes.length - index]))

export function useVehicleSorting<Row extends VehicleStatisticsRow = VehicleStatisticsRow>(
  grouping: Ref<VehicleGrouping>, slots: Ref<Slot[]>, sortOrders: Ref<SortOrder[]>,
  metricValue?: (vehicle: Row, slot: Slot) => number | null,
) {
  function sortValue(vehicle: Row, key: Exclude<SortKey, 'name'>) {
    if (key === 'tankType') return typeOrder.get(vehicle.tankType ?? '') ?? null
    if (key === 'tankLevel') return vehicle.tankLevel
    return metricValue ? metricValue(vehicle, key) : vehicle[key] ?? null
  }

  function compare(a: Row, b: Row) {
    for (const { key, ascending } of sortOrders.value) {
      if (key === 'name') {
        const comparison = vehicleName(a).localeCompare(vehicleName(b), 'ru')
        if (comparison) return ascending ? comparison : -comparison
        continue
      }

      const comparison = compareNullableNumbers(sortValue(a, key), sortValue(b, key), ascending)
      if (comparison) return comparison
    }

    if (sortOrders.value.some(({ key }) => key !== 'name' && key !== 'tankLevel' && key !== 'tankType')) {
      const secondary = compareNullableNumbers(a.battles ?? null, b.battles ?? null, false)
      if (secondary) return secondary
    }

    return a.rowKey.localeCompare(b.rowKey)
  }

  function toggle(key: SortKey, multiple = false) {
    sortOrders.value = toggleTableSort(sortOrders.value, key, key === 'name', multiple)
  }

  watch([grouping, slots, sortOrders], ([group, selected, orders]) => {
    const available = orders.filter(({ key }) => {
      if (key === 'tankLevel') return group !== 'classes'
      if (key === 'tankType') return group !== 'levels'
      if (key === 'name') return group === 'tanks'
      return selected.includes(key)
    })

    let next = available
    if (!next.length && selected.length) {
      const key = selected.includes('battles') ? 'battles' : selected[0]
      next = [{ key, ascending: false }]
    }

    if (next.length === orders.length && next.every((order, index) =>
      order.key === orders[index].key && order.ascending === orders[index].ascending)) return
    sortOrders.value = next
  }, { immediate: true })

  return { compare, toggle, sortOrders }
}
