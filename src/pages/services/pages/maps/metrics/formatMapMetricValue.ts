import { createNumberFormatter } from '@/shared/utils/processors/createNumberFormatter'
import { formatMetricValue } from '../../shared/columnSelector/utils/formatMetricValue'
import { battleMetricSlots } from '../../shared/battleMetrics/battleMetricCatalog'
import { mapBattleSlot, type MapMetricSlot } from './catalog/mapMetrics'

const balance = createNumberFormatter({ useGrouping: false, minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function formatMapWinRate(value: number) {
  return `${balance(value)}%`
}

export function spawnBalanceDifference(team1: number | null | undefined, team2: number | null | undefined) {
  return team1 == null || team2 == null ? null : Math.abs(team1 - team2)
}

export function mapMetricFormat({ metric, aggregation }: MapMetricSlot) {
  if (metric === 'spawnBalance' || metric === 'drawRate' || metric === 'captureRate') return 'percent'
  return battleMetricSlots[mapBattleSlot(metric, aggregation)].presentation.format
}

export function formatMapMetricValue(slot: MapMetricSlot, value: number | null | undefined, axisStep: number | null = null) {
  if (value == null || !Number.isFinite(value)) return '—'
  if (slot.metric === 'spawnBalance') {
    return axisStep === null || axisStep >= 0.1 ? formatMapWinRate(value) : formatMetricValue('percent', value, axisStep)
  }
  return formatMetricValue(mapMetricFormat(slot), value, axisStep)
}
