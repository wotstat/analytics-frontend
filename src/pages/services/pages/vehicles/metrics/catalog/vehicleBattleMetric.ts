import { battleMetricData } from '../../shared/metricData/battle/battleMetricData'
import { aggregationSections } from '../../../shared/columnSelector/utils/aggregations'
import type { BattleMetricDefinition, BattleMetricSlot } from '../../../shared/battleMetrics/battleMetricCatalog'
import type { MetricCatalogEntry, MetricHistory, MetricDefinition } from '../utils/metricTypes'

const history: MetricHistory = {
  splits: ['arena', 'platoon', 'result', 'battleLevel'], battleSample: true, outages: true,
}

export function vehicleBattleMetric({ id, presentation, aggregations, slots }: BattleMetricDefinition): MetricCatalogEntry<BattleMetricSlot> {
  const data = battleMetricData(id, Object.fromEntries(slots.map(({ key, expression }) => [key, expression])))
  const metrics = Object.fromEntries(slots.map(({ key, presentation }) => [key, { ...presentation, data, history }])) as Record<BattleMetricSlot, MetricDefinition>

  return {
    metrics,
    tiles: [{
      ...presentation, id, defaultValue: id, values: slots.map(({ key }) => key),
      sections: aggregations.length ? aggregationSections(id, aggregations, variant => `${id}_${variant}` as BattleMetricSlot) : undefined,
    }],
  }
}
