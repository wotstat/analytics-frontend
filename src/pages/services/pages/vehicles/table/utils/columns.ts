import { rowColumns } from '../../../shared/table/utils/rowColumns'

export const vehicleColumns = {
  ...rowColumns,
  tankLevel: { key: 'tankLevel', label: 'Уровень', width: 40, sortable: true, interactive: true },
  tankType: { key: 'tankType', label: 'Тип техники', width: 40, sortable: true, interactive: true },
} as const

export const vehicleNameColumn = (tableWidth: number) => ({
  key: 'name',
  label: 'Название танка',
  width: Math.max(140, tableWidth * 0.25),
  align: 'left',
  sortable: true,
  interactive: true,
} as const)
