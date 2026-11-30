import { romanNumberProcessor } from '@/shared/utils/processors/processors'
import { comparisonFilterLabels, vehicleClassLabel } from '../../../shared/meta/utils/labels'
import { summarize } from '../../../shared/meta/utils/text'
import type { MapFilters } from '../../filters/mapFilters'

type TankLabel<Filters> = (filters: Filters) => string

export function tankSelectionLabel(filters: Pick<MapFilters, 'tankTypes' | 'tankLevels'>) {
  const types = filters.tankTypes.map(vehicleClassLabel).join(', ')
  const levels = [...filters.tankLevels].sort((a, b) => a - b).map(romanNumberProcessor)
  const levelLabel = levels.length ? `${levels.join(', ')} ${levels.length === 1 ? 'уровень' : 'уровни'}` : ''
  return [types, levelLabel].filter(Boolean).join(' · ')
}

export function tankNamesLabel(names: readonly string[]) {
  return `Техника: ${summarize(names)}`
}

export function mapComparisonFilterLabels<Filters extends Pick<MapFilters, 'regions' | 'battleModes'>>(
  filters: readonly Filters[], tankLabel: TankLabel<Filters>,
) {
  const hasTankFilter = filters.some(filter => tankLabel(filter))
  return comparisonFilterLabels(filters, filter => {
    if (!hasTankFilter) return []
    return [tankLabel(filter) || 'Вся техника']
  })
}
