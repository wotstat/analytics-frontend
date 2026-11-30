import { computed } from 'vue'
import { useQueryStorage } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { mapTableSettingsParams, type MapTableFilters } from '../table/mapTableSettings'
import { mapFilterParams, mapFiltersFromParams } from './mapFilterParams'
import type { MapFilters } from './mapFilters'

export function useMapQueryStorage() {
  const storage = useQueryStorage({ ...mapFilterParams, ...mapTableSettingsParams }, { history: 'push' })
  const p = storage.params

  const filters = computed<MapFilters>({
    get: () => mapFiltersFromParams({
      regions: p.regions.value,
      battleModes: p.battleModes.value,
      tankTags: p.tankTags.value,
      tankTypes: p.tankTypes.value,
      tankLevels: p.tankLevels.value,
    }),
    set: value => storage.patch({
      ...value,
      regions: new Set(value.regions),
      tankTags: new Set(value.tankTags),
      tankTypes: new Set(value.tankTypes),
      tankLevels: new Set(value.tankLevels),
    }),
  })

  const localFilters = computed<MapTableFilters>({
    get: () => ({ onlyActual: p.onlyActual.value, minBattles: p.minBattles.value }),
    set: value => storage.patch(value),
  })

  return { filters, localFilters, search: p.search, period: p.period, slots: p.slots, sort: p.sort }
}
