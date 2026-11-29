import { aggregations, quantileLevels, type Aggregation } from '../columnSelector/utils/aggregations'
import type { MetricPresentation } from '../columnSelector/utils/metricPresentation'
import type { StatisticExpression } from './expressions'

type StatisticPresentation = MetricPresentation & { badgeTextColor?: string }

export type StatisticMetric<Key extends string, Value extends string> = {
  id: Key
  presentation: StatisticPresentation
  aggregations: readonly Aggregation[]
  slots: readonly StatisticSlot<Value>[]
}

export type StatisticSlot<Key extends string> = { key: Key, presentation: MetricPresentation, expression: StatisticExpression }

type StatisticDefinition<Variants extends readonly Aggregation[]> = StatisticPresentation & StatisticExpression & {
  defaultLabel?: string
  aggregations?: Variants
  column?: string
  valueCount?: boolean
}

function aggregationExpression(column: string, valueCount: boolean, aggregation: Aggregation, daily = false) {
  const value = `stats.${column}`
  const countColumn = valueCount ? `${column}ValueCount` : 'battles'
  const count = daily ? `sum(stats.${countColumn})` : `count(${value})`

  switch (aggregation) {
    case 'min': return `minOrNull(${value}${daily ? 'Min' : ''})`
    case 'max': return `maxOrNull(${value}${daily ? 'Max' : ''})`
    case 'zero': {
      const zeroCount = daily ? `sum(${value}ZeroCount)` : `countIf(${value} = 0)`
      return `${zeroCount} / nullIf(${count}, 0) * 100`
    }
    default: {
      const index = quantileLevels.indexOf(Number(aggregation.slice(1)) / 100) + 1
      const quantileFunction = daily ? 'quantilesTDigestMerge' : 'quantilesTDigest'
      const quantileValue = daily ? `${value}QuantilesState` : value
      return `if(${count} = 0, NULL, ${quantileFunction}(${quantileLevels.join(', ')})(${quantileValue})[${index}])`
    }
  }
}

export function defineStatisticMetric<const Key extends string, const Variants extends readonly Aggregation[] = readonly []>(
  key: Key, definition: StatisticDefinition<Variants>): StatisticMetric<Key, Key | `${Key}_${Variants[number]}`> {
  type Value = Key | `${Key}_${Variants[number]}`
  const { defaultLabel, aggregations: variants = [], sql, dailySql, column = key, valueCount = false, badgeTextColor, ...presentation } = definition
  const slots: StatisticSlot<Value>[] = [{
    key,
    presentation: { ...presentation, label: defaultLabel ?? presentation.label, variantLabel: variants.length ? 'Сред.' : undefined },
    expression: { sql, dailySql },
  }]

  for (const aggregation of variants) {
    slots.push({
      key: `${key}_${aggregation}` as Value,
      expression: {
        sql: aggregationExpression(column, valueCount, aggregation),
        dailySql: aggregationExpression(column, valueCount, aggregation, true),
      },
      presentation: {
        ...presentation, label: `${presentation.label} · ${aggregations[aggregation].label}`,
        headingLabel: aggregations[aggregation].shortLabel, variantLabel: aggregations[aggregation].shortLabel,
        format: aggregation === 'zero' ? 'percent' : presentation.format,
      },
    })
  }

  return { id: key, presentation: { ...presentation, badgeTextColor }, aggregations: variants, slots }
}
