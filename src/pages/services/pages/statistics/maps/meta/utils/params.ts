import { readQueryParams } from '@/shared/uiKit/queryStorage/utils/queryParamUtils'
import { deserializeMapSources } from '../../comparison/codec/codec'
import { mapComparisonParams } from '../../comparison/utils/mapComparisonParams'
import { mapFilterParams, mapFiltersFromParams } from '../../filters/mapFilterParams'
import { mapTableSettingsParams } from '../../table/mapTableSettings'

export const mapsPage = (url: URL) => /^\/services\/maps\/?$/.test(url.pathname)
export const hasMapComparison = (url: URL) => Boolean(url.searchParams.get('compare')?.trim())

export function readMapMetaParams(url: URL) {
  const filters = mapFiltersFromParams(readQueryParams(mapFilterParams, url))
  const table = readQueryParams(mapTableSettingsParams, url)
  const { metric, step, averageWindow } = readQueryParams(mapComparisonParams, url)
  const params = { filters, table, metric, step, averageWindow }
  const raw = url.searchParams.get('compare')?.trim() ?? ''

  try {
    const sources = deserializeMapSources(raw, filters)
    return { ...params, sources, invalidComparison: false }
  } catch {
    return { ...params, sources: [], invalidComparison: true }
  }
}
