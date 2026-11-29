import type { MetricGroupPresentation, MetricPresentation, MetricTileDefinition } from '../../../shared/columnSelector/utils/metricPresentation'
import type { VehicleHistorySplit } from '../../history/split/historySplit'
import type { MetricData } from '../../shared/metricData/utils/types'

export type MetricDateField = `${string}UpdatedDay`
export type MetricHistory = {
  splits: readonly VehicleHistorySplit[]
  battleSample: boolean
  outages: boolean
  isValidValue?: (value: number) => boolean
}

export type MetricDefinition = MetricPresentation & {
  data: MetricData
  history: MetricHistory
  updatedDayField?: MetricDateField
}

export type MetricCategory<Key extends string = string> = MetricGroupPresentation & { tiles: readonly MetricTileDefinition<Key>[] }
export type MetricCatalogEntry<Key extends string = string> = {
  metrics: Record<Key, MetricDefinition>
  tiles: readonly MetricTileDefinition<Key>[]
}
export type MetricCatalogSection = MetricGroupPresentation & { entries: readonly MetricCatalogEntry[] }
