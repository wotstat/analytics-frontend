import { getArenaName } from '@/shared/i18n/i18n'
import type { VehicleFilters } from '../../filters/types'
import type { VehiclesMetaParams } from './params'
import { selectionLabelParts, type SelectionLabel } from './selectionLabels'

export function filterLabels(filters: VehicleFilters) {
  const labels: string[] = []
  if (filters.arenas.length) labels.push(filters.arenas.map(getArenaName).join(', '))
  if (filters.platoon !== 'any') labels.push({ solo: 'Без взвода', duo: 'Взвод: 2', trio: 'Взвод: 3', large: 'Взвод: 4+' }[filters.platoon])
  if (filters.result !== 'any') labels.push({ win: 'Победы', loss: 'Поражения', draw: 'Ничьи' }[filters.result])
  if (filters.battleLevel !== 'any') labels.push({ same: 'Одноуровневые бои', top: 'В топе', middle: 'В середине', bottom: 'Внизу списка' }[filters.battleLevel])
  return labels
}

export function tableFilterLabels(params: VehiclesMetaParams) {
  const { table, filters } = params
  const labels: SelectionLabel[] = [
    ...filterLabels(filters).map(text => ({ text })),
    ...selectionLabelParts({ levels: [...table.levels], types: [...table.types], nations: [...table.nations] }),
  ]
  if (table.search) labels.push({ text: `Поиск: ${table.search}` })
  return labels
}

export const tableHeading = (params: VehiclesMetaParams) => ({
  tanks: 'Статистика техники',
  levels: 'Статистика уровней',
  classes: 'Статистика типов',
  classesByLevel: 'Типы по уровням',
})[params.table.grouping]
