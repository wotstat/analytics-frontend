import { battleModeSelection, type BattleModeSelectionKey } from '@/shared/game/domain/battleModes/battleModeSelection'
import type { QueryRegion } from '@/shared/game/domain/region/regions'
import type { TableStatisticsPeriod } from '../../table/statisticsPeriods'

type StatisticsFilters = { regions: readonly QueryRegion[], battleModes: readonly BattleModeSelectionKey[] }

export const regionLabel = (filters: Pick<StatisticsFilters, 'regions'>) => filters.regions.join(' / ') || 'Все регионы'
export const modeLabel = (filters: Pick<StatisticsFilters, 'battleModes'>) => filters.battleModes.map(mode => battleModeSelection(mode).title).join(', ') || 'Все режимы'

export function comparisonFilterLabels<Filters extends StatisticsFilters>(filters: readonly Filters[], filterLabels: (filter: Filters) => string[]) {
  const modes = filters.map(modeLabel)
  const commonMode = modes.every(mode => mode === modes[0]) ? modes[0] ?? '' : ''
  const labels = filters.map(filterLabels)
  const commonLabels = (labels[0] ?? []).filter(label => labels.every(source => source.includes(label)))

  const regionKeys = filters.map(source => [...source.regions].sort().join(','))
  const differentRegions = regionKeys.some(key => key !== regionKeys[0])
  const regions = [...new Set(filters.flatMap(source => source.regions))]
  let region = regions.join(' / ') || 'Все регионы'
  if (filters.some(source => !source.regions.length)) region = 'Все регионы'

  const sources = filters.map((source, index) => {
    const details: string[] = []
    if (differentRegions) details.push(regionLabel(source))
    if (!commonMode) details.push(modes[index])
    details.push(...labels[index].filter(label => !commonLabels.includes(label)))
    return details.join(' · ')
  })

  return { region, mode: commonMode, labels: commonLabels, sources }
}

export const periodLabel = (days: TableStatisticsPeriod) => ({ 1: 'Последний день', 7: 'Последние 7 дней', 30: 'Последние 30 дней' })[days]

const vehicleClasses: Record<string, string> = { HT: 'ТТ', MT: 'СТ', LT: 'ЛТ', AT: 'ПТ-САУ', SPG: 'САУ' }
export const vehicleClassLabel = (type: string) => vehicleClasses[type] ?? type
