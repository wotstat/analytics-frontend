import { aggregations, type Aggregation } from '../../../shared/columnSelector/utils/aggregations'
import type { MetricTileDefinition } from '../../../shared/columnSelector/utils/metricPresentation'
import { battleMetricCatalog, type BattleMetricDefinition } from '../../../shared/battleMetrics/battleMetricCatalog'

type MapMetricPresentation = Pick<MetricTileDefinition, 'label' | 'icon' | 'subtitle' | 'color' | 'badgeTextColor'> & {
  aggregations?: readonly Aggregation[]
  delta?: boolean
}

const mapOnlyMetrics = [
  { id: 'spawnBalance', label: 'Баланс респов', icon: 'win' },
  { id: 'drawRate', label: 'Ничьи', icon: 'tank-equal' },
  { id: 'captureRate', label: 'Победы захватом базы', icon: 'base-capture', delta: true },
] as const satisfies readonly (MapMetricPresentation & { id: string })[]

export type MapMetric = BattleMetricDefinition['id'] | typeof mapOnlyMetrics[number]['id']
export type MapAggregation = 'value' | Aggregation
export type MapMetricSlot = { metric: MapMetric, aggregation: MapAggregation }
type MapMetricDefinition = MapMetricPresentation & { id: MapMetric }

const mapOverviewMetrics: readonly MapMetric[] = ['battles', 'playerCount', 'spawnBalance', 'duration', 'drawRate', 'captureRate']

function toMapMetric({ id, presentation, aggregations }: BattleMetricDefinition): MapMetricDefinition {
  const { label, icon, subtitle, color, badgeTextColor } = presentation
  return {
    id, label, icon, subtitle, color, badgeTextColor,
    aggregations: aggregations.length ? aggregations : undefined,
    delta: !mapOverviewMetrics.includes(id),
  }
}

const battleCategories = battleMetricCatalog.map(({ entries, ...section }) => ({
  ...section, metrics: entries.map(toMapMetric),
}))
const metrics = [...battleCategories.flatMap(category => category.metrics), ...mapOnlyMetrics]
export const mapMetrics = Object.fromEntries(metrics.map(metric => [metric.id, metric])) as Record<MapMetric, MapMetricDefinition>

export const mapMetricCategories: { title: string, color?: string, metrics: MapMetricDefinition[] }[] = [
  { title: 'Карта и бои', metrics: mapOverviewMetrics.map(metric => mapMetrics[metric]) },
  ...battleCategories.map(category => ({
    ...category,
    metrics: category.metrics.filter(metric => !mapOverviewMetrics.includes(metric.id)),
  })).filter(category => category.metrics.length),
]

export const mapMetricOrder = mapMetricCategories.flatMap(category => category.metrics.map(metric => metric.id))
export const mapDeltaLabel = 'Разница по командам'

export function mapMetricLabel({ metric, aggregation }: MapMetricSlot, delta = false) {
  const definition = mapMetrics[metric]
  return [
    definition.label,
    definition.aggregations && (aggregation === 'value' ? 'Среднее' : aggregations[aggregation].label),
    delta && mapDeltaLabel,
  ].filter(Boolean).join(' · ')
}

export function mapMetricShortLabel({ metric, aggregation }: MapMetricSlot) {
  if (aggregation === 'value' || !mapMetrics[metric].aggregations) return ''
  return aggregations[aggregation].shortLabel
}
