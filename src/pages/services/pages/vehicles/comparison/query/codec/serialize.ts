import { Writer, invalid } from '@/shared/utils/encoding/compactBinary'
import { vehicleCompactor } from '@/shared/game/encoding/vehicles'
import { arenaCompactor } from '@/shared/game/encoding/arenas'
import type { VehicleFilters } from '../../../filters/types'
import { unrestrictedComparisonFilters, type SavedComparisonSource } from '../state'
import { comparisonFiltersFlag, encodeComparisonPayload } from '../../../../shared/comparison/codec/payload'
import { writeFilterTable } from '../../../../shared/comparison/codec/filterTable'
import { binaryLimits, MAX_SOURCES } from '../../../../shared/comparison/codec/limits'
import { vehicleComparisonVersion } from './codec'
import { encodeVehicleFilters } from './utils/filters'
import { writeSources } from './utils/sources'

export function serializeComparison(sources: readonly SavedComparisonSource[], context?: VehicleFilters): string {
  if (sources.length > MAX_SOURCES) return invalid()

  const output = new Writer(binaryLimits)
  const base = context ?? unrestrictedComparisonFilters()
  const filters = writeFilterTable(output, sources.map(source => source.filters), value => encodeVehicleFilters(value, base, arenaCompactor))
  const flags = (filters.present ? comparisonFiltersFlag : 0) | writeSources(output, sources, filters.references, vehicleCompactor)
  return encodeComparisonPayload(vehicleComparisonVersion, flags, output.finish())
}
