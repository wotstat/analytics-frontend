import { computed, ref, watch, type Ref } from 'vue'
import { createVehicleNameFilter } from '@/shared/game/components/vehicles/vehicleSearch'
import { vehicleName } from '../../vehicles/shared/vehicleName'
import type { LocalVehicleFilters } from '../../vehicles/table/filters/localFilters'
import { useVehicleSorting, type SortOrder } from '../../vehicles/table/utils/useVehicleSorting'
import type { Slot } from '../../vehicles/metrics/catalog/vehicleMetrics'
import {
  achievementDelta, achievements,
  type AchievementKind, type AchievementDeltaSelection, type AchievementStatisticsRow,
} from './achievements'

type Filters = LocalVehicleFilters & {
  search: string
  deltaPeriod: AchievementDeltaSelection
  sortByDelta: boolean
}

export function pinAchievementTank(rows: AchievementStatisticsRow[], vehicles: AchievementStatisticsRow[], tag?: string) {
  if (!tag) return rows
  const pinned = vehicles.find(row => row.rowKey === tag)
  if (!pinned) return rows
  return [pinned, ...rows.filter(row => row.rowKey !== tag)]
}

export function useAchievementTableRows(
  kind: AchievementKind,
  vehicles: () => AchievementStatisticsRow[],
  sort: Ref<SortOrder[]>,
  filters: () => Filters,
) {
  const definition = achievements[kind]
  const slots = [...definition.slots].reverse()
  const settings = computed(filters)

  const sortByDelta = computed(() => settings.value.sortByDelta && settings.value.deltaPeriod !== 'none')
  const sorting = useVehicleSorting<AchievementStatisticsRow>(ref('tanks'), ref(slots), sort, (vehicle, slot) => {
    if (sortByDelta.value) return achievementDelta(vehicle, slot, settings.value.deltaPeriod)
    return vehicle[slot] ?? null
  })

  watch(sortByDelta, enabled => {
    if (!enabled || sort.value.some(({ key }) => slots.includes(key as Slot))) return
    sort.value = [{ key: definition.defaultSortSlot, ascending: false }]
  }, { immediate: true })

  const activeMetric = computed(() => {
    for (const { key } of sort.value) {
      if (key !== 'name' && key !== 'tankType' && key !== 'tankLevel') return key
    }
    return definition.defaultSortSlot
  })

  // У отметок три знака. Дополнительную планку 100% выводим при сортировке по ней.
  const intervalMetrics = computed(() => {
    if (sort.value.some(order => order.key === 'marks_p100')) return slots
    return slots.filter(metric => metric !== 'marks_p100')
  })

  function previousValue(row: AchievementStatisticsRow) {
    const metric = activeMetric.value
    const current = row[metric]
    const delta = achievementDelta(row, metric, settings.value.deltaPeriod)
    if (current == null || delta === null || delta === 0) return null

    const previous = current - delta
    return Number.isFinite(previous) ? previous : null
  }

  const rows = computed(() => {
    const { search, levels, types, nations, onlyActual, minBattles, minPlayers } = settings.value
    const match = createVehicleNameFilter(search)

    return vehicles().filter(vehicle => {
      if (onlyActual && !vehicle.isActual) return false
      if (minBattles > 0 && vehicle.battles <= minBattles) return false
      if (minPlayers > 0 && vehicle.playerCount <= minPlayers) return false
      if (match(vehicleName(vehicle)) === null) return false
      if (levels.length && !levels.some(level => level === vehicle.tankLevel)) return false
      if (types.length && !types.some(type => type === vehicle.tankType)) return false
      return !nations.length || nations.some(nation => nation === vehicle.tankTag?.split(':')[0])
    }).sort(sorting.compare)
  })

  return { rows, slots, sorting, activeMetric, intervalMetrics, previousValue }
}
