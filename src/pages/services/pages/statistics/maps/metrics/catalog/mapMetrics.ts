import { aggregations, type Aggregation } from '../../../shared/columnSelector/utils/aggregations'
import type { MetricPresentation, MetricTileDefinition } from '../../../shared/columnSelector/utils/metricPresentation'
import { battleMetricCatalog, type BattleMetricDefinition, type BattleMetricSlot } from '../../../shared/battleMetrics/battleMetricCatalog'

type MapMetricPresentation = Pick<MetricPresentation, 'label' | 'icon' | 'subtitle' | 'color' | 'headingLabel' | 'headingColor'> & Pick<MetricTileDefinition, 'badgeTextColor'> & {
  aggregations?: readonly Aggregation[]
  delta?: boolean
  historyFromDay?: string
}

const mapOnlyMetrics = [
  { id: 'spawnBalance', label: 'Баланс респов', icon: 'winrate', delta: true },
  { id: 'drawRate', label: 'Ничьи', icon: 'draw' },
  { id: 'captureRate', label: 'Победы захватом базы', icon: 'base-capture', delta: true, historyFromDay: '2026-02-01' },
] as const satisfies readonly (MapMetricPresentation & { id: string })[]

type MapBattleMetric = Exclude<BattleMetricDefinition['id'], 'winrate'>
export type MapMetric = MapBattleMetric | typeof mapOnlyMetrics[number]['id']
export type MapAggregation = 'value' | Aggregation
export type MapMetricSlot = { metric: MapMetric, aggregation: MapAggregation, delta?: true }
export type MapMetricKey = `${MapMetric}:${MapAggregation}${'' | ':delta'}`

export const mapBattleCountSlot = { metric: 'battles', aggregation: 'value' } as const satisfies MapMetricSlot

export const defaultMapColumns: MapMetricSlot[] = [
  mapBattleCountSlot,
  { metric: 'spawnBalance', aggregation: 'value' },
  { metric: 'spawnBalance', aggregation: 'value', delta: true },
  { metric: 'duration', aggregation: 'value' },
  { metric: 'drawRate', aggregation: 'value' },
  { metric: 'captureRate', aggregation: 'value' },
  { metric: 'lifeTime', aggregation: 'value' },
  { metric: 'assist', aggregation: 'value' },
]

type MapMetricDefinition = MapMetricPresentation & { id: MapMetric }

const mapOverviewMetrics: readonly MapMetric[] = ['battles', 'playerCount', 'spawnBalance', 'drawRate', 'captureRate', 'duration']
const setupMetrics: readonly MapBattleMetric[] = ['higherTierEnemies', 'sameTierEnemies', 'lowerTierEnemies', 'maxHealth']

function toMapMetric({ id, presentation, aggregations }: BattleMetricDefinition): MapMetricDefinition | null {
  if (id === 'winrate') return null
  const { label, icon, subtitle, color, badgeTextColor, headingLabel, headingColor } = presentation
  return {
    id, label, icon, subtitle, color, badgeTextColor, headingLabel, headingColor,
    aggregations: aggregations.length ? aggregations : undefined,
    delta: !mapOverviewMetrics.includes(id) && !setupMetrics.includes(id),
  }
}

const battleCategories = battleMetricCatalog.map(({ entries, ...section }) => ({
  ...section, metrics: entries.map(toMapMetric).filter(metric => metric !== null),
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

export function mapBattleSlot(metric: MapBattleMetric, aggregation: MapAggregation): BattleMetricSlot {
  return aggregation === 'value' ? metric : `${metric}_${aggregation}` as BattleMetricSlot
}

export function mapMetricLabel({ metric, aggregation, delta }: MapMetricSlot) {
  const definition = mapMetrics[metric]
  return [
    definition.label,
    definition.aggregations && aggregation !== 'value' && aggregations[aggregation].label,
    delta && mapDeltaLabel,
  ].filter(Boolean).join(' · ')
}

export function mapMetricShortLabel({ metric, aggregation }: MapMetricSlot) {
  if (aggregation === 'value' || !mapMetrics[metric].aggregations) return ''
  return aggregations[aggregation].shortLabel
}

export function mapMetricKey({ metric, aggregation, delta }: MapMetricSlot): MapMetricKey {
  return `${metric}:${aggregation}${delta ? ':delta' : ''}`
}

export function mapSlotFromKey(key: MapMetricKey): MapMetricSlot {
  const [metric, aggregation, variant] = key.split(':') as [MapMetric, MapAggregation, 'delta'?]
  return variant === 'delta' ? { metric, aggregation, delta: true } : { metric, aggregation }
}

export function sameMapSlot(left: MapMetricSlot, right: MapMetricSlot) {
  return left.metric === right.metric && left.aggregation === right.aggregation && left.delta === right.delta
}

export function orderMapSlots(slots: readonly MapMetricSlot[]) {
  return mapMetricOrder.flatMap(metric => {
    const selected = slots.filter(slot => slot.metric === metric)
    const aggregations = new Set(selected.map(slot => slot.aggregation))
    return [...aggregations].flatMap(aggregation => selected
      .filter(slot => slot.aggregation === aggregation)
      .sort((left, right) => Number(left.delta === true) - Number(right.delta === true)))
  })
}
