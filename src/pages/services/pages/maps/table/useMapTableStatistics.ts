import { computed } from 'vue'
import { LONG_CACHE, mergeStatuses, success } from '@/db'
import { DAY } from '@/shared/ui/chart/timeSeries/utils/timeSeriesTime'
import { historyDayStart, historyDayString } from '../../shared/history/period/historyStep'
import type { TableStatisticsPeriod } from '../../shared/table/statisticsPeriods'
import type { MapFilters } from '../filters/mapFilters'
import { mapMetricKey, type MapMetricSlot } from '../metrics/catalog/mapMetrics'
import { mapColumnQuery, mapLatestRowsQuery, type MapLatestRow, type MapMetricRow } from '../metrics/mapStatisticsQuery'
import { useMapMetricQueries } from '../metrics/useMapMetricQueries'

type MapTableOptions = {
  filters: MapFilters
  days: TableStatisticsPeriod
  onlyActual: boolean
  beforeDay: string
  columns: readonly MapMetricSlot[]
}

function columnQueryKey(slot: MapMetricSlot) {
  return mapMetricKey(slot.metric === 'spawnBalance' ? { ...slot, delta: undefined } : slot)
}

export function useMapTableStatistics(options: () => MapTableOptions) {
  const context = computed(options)
  const baseQueries = computed(() => {
    const sql = mapLatestRowsQuery(context.value.filters, context.value.beforeDay)
    return sql ? [{ sql, cache: LONG_CACHE }] : []
  })
  const base = useMapMetricQueries<MapLatestRow>(baseQueries)
  const rows = computed(() => {
    if (base.status.value !== success || !baseQueries.value.length) return []

    const latestRows = base.getResult(baseQueries.value[0])?.data
    if (!latestRows?.length) return []

    const { days, beforeDay, onlyActual } = context.value
    const currentFrom = historyDayString(historyDayStart(beforeDay) - days * DAY)
    const latestDay = latestRows.reduce((latest, { day }) => day > latest ? day : latest, '')
    const actualFrom = (() => {
      if (latestDay >= currentFrom) return currentFrom
      return historyDayString(historyDayStart(latestDay) - (days - 1) * DAY)
    })()

    return latestRows.flatMap(row => {
      const isActual = row.day >= actualFrom
      if (onlyActual && !isActual) return []
      const end = row.day >= currentFrom ? beforeDay : historyDayString(historyDayStart(row.day) + DAY)
      return [{ ...row, isActual, beforeDay: end }]
    })
  })

  const querySlots = computed(() => new Map(context.value.columns.map(slot => [columnQueryKey(slot), slot])))
  const columnQueries = computed(() => {
    const { filters, days } = context.value
    return [...querySlots.value].flatMap(([key, slot]) => {
      const sql = mapColumnQuery(filters, days, rows.value, slot, slot.delta === true && slot.metric !== 'spawnBalance')
      return sql ? [{ key, sql }] : []
    })
  })
  const columns = useMapMetricQueries<MapMetricRow>(columnQueries)
  const status = computed(() => mergeStatuses(base.status.value, columns.status.value))
  const progress = computed(() => ({
    completed: base.completed.value + columns.completed.value,
    total: baseQueries.value.length + (base.status.value === success ? columnQueries.value.length : querySlots.value.size),
  }))
  const values = computed(() => {
    const rowsByQuery = new Map(columnQueries.value.map(request => [request.key,
      new Map(columns.getResult(request)?.data?.map(row => [row.arenaTag, row])),
    ]))
    const values = new Map<string, Map<string, MapMetricRow>>()
    for (const slot of context.value.columns) {
      const rows = rowsByQuery.get(columnQueryKey(slot))
      if (rows) values.set(mapMetricKey(slot), rows)
    }
    return values
  })

  function retry() {
    base.retryQueries()
    columns.retryQueries()
  }

  return { rows, values, status, progress, retry }
}
