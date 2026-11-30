import { oneOfParam } from '@/shared/uiKit/queryStorage/params'
import type { QueryParam, QueryValues } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { comparisonAnnotationsParam } from '../../../shared/comparison/annotations'
import type { MapMetricSlot } from '../../metrics/catalog/mapMetrics'
import { mapSlotSerializer } from '../../metrics/mapSlotSerializer'
import { mapFilterParams, mapFiltersFromParams } from '../../filters/mapFilterParams'
import { deserializeMapSources, serializeMapSources } from '../codec/codec'
import type { SavedMapSource } from '../mapComparisonState'

type ComparisonContext = QueryValues<typeof mapFilterParams>

const compareParam = {
  label: 'compare',
  key: 'maps.compare',
  priority: -10,
  default: [] as SavedMapSource[],
  serialize: (sources, context) => serializeMapSources(sources, context && mapFiltersFromParams(context)),
  deserialize: (raw, context) => deserializeMapSources(raw, context && mapFiltersFromParams(context)),
  context: mapFilterParams,
} satisfies QueryParam<SavedMapSource[], ComparisonContext>

const comparisonSettingsAvailability = {
  context: { compare: compareParam },
  enabled: ({ compare }: { compare: SavedMapSource[] }) => compare.length > 0,
}

export const mapComparisonParams = {
  compare: compareParam,
  metric: {
    ...mapSlotSerializer,
    label: 'metric',
    key: 'maps.compare.metric',
    default: { metric: 'spawnBalance', aggregation: 'value' } as MapMetricSlot,
    ...comparisonSettingsAvailability,
  },
  step: oneOfParam(['day', 'week', 'month'], 'day', { key: 'maps.compare.step', ...comparisonSettingsAvailability }),
  averageWindow: oneOfParam([3, 5, 7], null, { label: 'avg', key: 'maps.compare.averageWindow', ...comparisonSettingsAvailability }),
  annotations: { ...comparisonAnnotationsParam, key: 'maps.compare.annotations', ...comparisonSettingsAvailability },
}
