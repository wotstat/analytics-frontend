import { invalid, Writer } from '@/shared/utils/encoding/compactBinary'
import { readFilterTable, writeFilterTable } from '../../../shared/comparison/codec/filterTable'
import { binaryLimits, MAX_SOURCES } from '../../../shared/comparison/codec/limits'
import { comparisonFiltersFlag, decodeComparisonPayload, encodeComparisonPayload } from '../../../shared/comparison/codec/payload'
import { createMapFilters, type MapFilters } from '../../filters/mapFilters'
import { snapshotMapFilters, type SavedMapSource } from '../mapComparisonState'
import { encodeMapFilters, readMapFilters } from './filters'
import { readMapSources, writeMapSources } from './sources'

const mapsComparisonVersion = 2

export function serializeMapSources(sources: readonly SavedMapSource[], context = createMapFilters()): string {
  if (!sources.length) return ''
  if (sources.length > MAX_SOURCES) return invalid()

  const output = new Writer(binaryLimits)
  const base = snapshotMapFilters(context)
  const filters = writeFilterTable(output, sources.map(source => source.filters), value => encodeMapFilters(value, base))
  const flags = (filters.present ? comparisonFiltersFlag : 0) | writeMapSources(output, sources, filters.references)
  return encodeComparisonPayload(mapsComparisonVersion, flags, output.finish())
}

export function deserializeMapSources(raw: string, context: MapFilters = createMapFilters()): SavedMapSource[] {
  if (!raw) return []

  const { input, flags } = decodeComparisonPayload(raw, mapsComparisonVersion)
  const base = snapshotMapFilters(context)
  const filters = flags & comparisonFiltersFlag ? readFilterTable(input, base, readMapFilters) : [base]
  return readMapSources(input, filters, flags)
}
