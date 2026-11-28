import type { Serializer } from '@/shared/uiKit/queryStorage/serializers/types'

export const tableStatisticsPeriods = [
  { value: 1, label: 'За последний день' },
  { value: 7, label: 'За последнюю неделю' },
  { value: 30, label: 'За последний месяц' },
] as const

export type TableStatisticsPeriod = typeof tableStatisticsPeriods[number]['value']

export const defaultTableStatisticsPeriod: TableStatisticsPeriod = 30
const periodKeys = new Map<TableStatisticsPeriod, string>([[1, 'day'], [7, 'week'], [30, 'month']])
const periodsByKey = new Map([...periodKeys].map(([period, key]) => [key, period]))

export const statisticsPeriodSerializer: Serializer<TableStatisticsPeriod> = {
  serialize: period => {
    const key = periodKeys.get(period)
    if (key === undefined) throw new Error('Unknown statistics period')
    return key
  },
  deserialize: raw => {
    const period = periodsByKey.get(raw)
    if (period === undefined) throw new Error('Unknown statistics period query key')
    return period
  },
}
