import { i18n as iconLabels } from '@/shared/game/components/efficiencyIcon/i18n'
import { availableSlots, metricTileFor, type Slot } from '../../vehicles/metrics/catalog/vehicleMetrics'

export const achievementHistoryColors = ['#db34f2', '#3cd3fe', '#30d158', '#ffd600']
export const achievementTooltipGroup = 'achievementMetric'

export function achievementLabel(slot: Slot) {
  if (slot === 'marks_p100') return '100%'
  return metricTileFor(slot).label
}

export function achievementTooltip(slot: Slot) {
  const title = iconLabels.ru[availableSlots[slot].icon]
  if (slot === 'marks_p100') return { title, text: 'Максимальная планка суммарного урона' }

  const [kind, percentile] = slot.split('_p')
  const metric = kind === 'marks' ? 'Суммарный урон' : 'Чистый опыт'
  return { title, text: `${metric} выше ${percentile}% игроков` }
}

export function achievementSeriesTag(sourceTag: string, slot: Slot) {
  return JSON.stringify([sourceTag, slot])
}

export function achievementSeriesColor(color: string, index: number, count: number) {
  const opacity = count <= 1 ? 100 : 100 - 60 * index / (count - 1)
  return `color-mix(in srgb, ${color} ${opacity}%, transparent)`
}
