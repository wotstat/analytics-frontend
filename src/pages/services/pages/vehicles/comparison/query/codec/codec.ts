import type { VehicleFilters } from '../../../filters/types'
import { unrestrictedComparisonFilters, type SavedComparisonSource } from '../state'
import { comparisonFiltersFlag, decodeComparisonPayload } from '../../../../shared/comparison/codec/payload'
import { readFilterTable } from '../../../../shared/comparison/codec/filterTable'
import { readVehicleFilters } from './utils/filters'
import { readSources } from './utils/sources'

export const vehicleComparisonVersion = 1

export function deserializeComparison(raw: string, context?: VehicleFilters): SavedComparisonSource[] {
  const { input, flags } = decodeComparisonPayload(raw, vehicleComparisonVersion)
  const base = context ?? unrestrictedComparisonFilters()
  const filters = flags & comparisonFiltersFlag ? readFilterTable(input, base, readVehicleFilters) : [base]
  return readSources(input, filters, flags)
}
