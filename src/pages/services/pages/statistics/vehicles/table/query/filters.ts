import { computed } from 'vue'
import { defineParams, type QueryStorage } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { booleanParam, oneOfParam, setOfParam, stringParam } from '@/shared/uiKit/queryStorage/params'
import { nations } from '@/shared/game/domain/vehicles/nations'
import { vehicleTypes } from '@/shared/game/domain/vehicles/types'
import { battleThresholds } from '../../../shared/table/filters/battleThresholds'
import { createLocalVehicleFilters, playerThresholds, vehicleLevels, type LocalVehicleFilters } from '../filters/localFilters'

const defaults = createLocalVehicleFilters()
const levelOptions: readonly number[] = vehicleLevels

export const vehicleListFilterParams = defineParams({
  search: stringParam('', { key: 'vehicles.search', priority: 90, history: 'replace', debounce: 300 }),
  types: setOfParam(vehicleTypes, defaults.types, { label: 'type', key: 'vehicles.types', priority: 80 }),
  nations: setOfParam(nations, defaults.nations, { label: 'nation', key: 'vehicles.nations', priority: 70 }),
  levels: setOfParam(levelOptions, defaults.levels, { label: 'level', key: 'vehicles.levels', priority: 60 }),
  onlyActual: booleanParam(defaults.onlyActual, { label: 'only-actual', key: 'vehicles.onlyActual', priority: 50 }),
  minBattles: oneOfParam(battleThresholds, defaults.minBattles, { label: 'min-battles', key: 'vehicles.minBattles', priority: 40 }),
  minPlayers: oneOfParam(playerThresholds, defaults.minPlayers, { label: 'min-players', key: 'vehicles.minPlayers', priority: 30 }),
})

export function useLocalVehicleFilters(storage: QueryStorage<typeof vehicleListFilterParams>) {
  const p = storage.params
  return computed<LocalVehicleFilters>({
    get: () => ({
      levels: [...p.levels.value],
      nations: [...p.nations.value],
      types: [...p.types.value],
      onlyActual: p.onlyActual.value,
      minBattles: p.minBattles.value,
      minPlayers: p.minPlayers.value,
    }),
    set: value => storage.patch({
      ...value, levels: new Set(value.levels), nations: new Set(value.nations), types: new Set(value.types),
    }),
  })
}
