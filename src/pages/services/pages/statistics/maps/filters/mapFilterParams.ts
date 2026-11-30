import { battleModeQueryParam } from '@/shared/game/domain/battleModes/battleModeQueryParam'
import { regionQueryParam } from '@/shared/game/domain/region/regionQueryParam'
import { vehicleLevels, vehicleTypes } from '@/shared/game/domain/vehicles/types'
import { setOfParam, setParam } from '@/shared/uiKit/queryStorage/params'
import { stringSerializer } from '@/shared/uiKit/queryStorage/serializers/stringSerializer'
import { defineParams, type QueryValues } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { mapTankTagPattern, type MapFilters } from './mapFilters'

export const mapFilterParams = defineParams({
  regions: regionQueryParam,
  battleModes: { ...battleModeQueryParam, key: 'maps.battleModes', priority: 150 },
  tankTags: setParam(stringSerializer, [], {
    label: 'tank', key: 'maps.tanks', priority: 140, validate: tag => mapTankTagPattern.test(tag),
  }),
  tankTypes: setOfParam(vehicleTypes, [], { label: 'type', key: 'maps.types', priority: 130 }),
  tankLevels: setOfParam(vehicleLevels, [], { label: 'level', key: 'maps.levels', priority: 120 }),
})

export function mapFiltersFromParams(params: QueryValues<typeof mapFilterParams>): MapFilters {
  return {
    regions: [...params.regions],
    battleModes: params.battleModes,
    tankTags: [...params.tankTags],
    tankTypes: [...params.tankTypes],
    tankLevels: [...params.tankLevels],
  }
}
