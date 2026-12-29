import { onScopeDispose, reactive, shallowReactive, toValue, watch, type MaybeRefOrGetter } from 'vue'
import { createConcurrencyGroup, error, loading, success, type CachePolicy, type ConcurrencyGroup, type Status } from '@/db'
import type { VehicleFilters } from '../filters/types'
import type { VehicleSelection } from '../shared/vehicleGrouping'
import type { VehicleHistoryPeriod } from '../shared/types'
import { VEHICLE_STATISTICS_QUERY_OPTIONS } from '../shared/vehicleStatisticsQuery'
import { availableSlots, type Slot } from '../metrics/catalog/vehicleMetrics'
import { createHistoryRequests, historyQueryKey } from '../../shared/history/historyRequests'
import type { HistoryStep } from '../../shared/history/period/historyStep'
import type { VehicleHistorySplit } from './split/historySplit'
import { vehicleHistoryQueries, type VehicleHistoryQueries } from './vehicleHistoryQuery'

type HistorySource = { tag: string, filters: VehicleFilters, selection: VehicleSelection, split?: VehicleHistorySplit | null }
type HistoryValues = Pick<VehicleHistoryPeriod, 'periodStart' | 'splitKey'> & Partial<Record<Slot, number | null>>
type HistoryState = { status: Status, data: VehicleHistoryPeriod[] }
type HistoryPlan = { key: string, parts: VehicleHistoryQueries, concurrency: ConcurrencyGroup }

const rowKey = (row: HistoryValues) => JSON.stringify([row.periodStart, row.splitKey ?? null])

export function useVehicleHistories(sources: MaybeRefOrGetter<readonly HistorySource[]>, options: {
  beforeDay: string | ((filters: VehicleFilters) => string | undefined)
  recentCache?: CachePolicy
  step: MaybeRefOrGetter<HistoryStep>
  slot: MaybeRefOrGetter<Slot>
}) {
  const states = shallowReactive(new Map<string, HistoryState>())
  const retries = reactive(new Map<string, number>())
  const plans = new Map<string, HistoryPlan>()
  const requests = createHistoryRequests<HistoryValues>(VEHICLE_STATISTICS_QUERY_OPTIONS)
  const concurrency = createConcurrencyGroup(5)

  function load(sql: string, cache: CachePolicy, concurrency: ConcurrencyGroup) {
    return requests.load(historyQueryKey(sql, cache), { sql, cache }, concurrency)
  }

  function cachedHistory(parts: VehicleHistoryQueries,
    get = (sql: string, policy: CachePolicy) => requests.getCached(historyQueryKey(sql, policy))): VehicleHistoryPeriod[] | null {
    const rows: VehicleHistoryPeriod[] = []
    for (const part of parts) {
      const base = get(part.base, part.cache)
      if (!base) return null
      if (!base.length) continue
      const metrics = part.metric ? get(part.metric, part.cache) : []
      if (!metrics) return null
      const byKey = new Map(metrics.map(row => [rowKey(row), row]))
      for (const row of base) {
        const period = { ...row, ...byKey.get(rowKey(row)) }
        for (const [key, value] of Object.entries(period)) {
          if (typeof value !== 'number') continue
          const slot = key as Slot
          const validate = availableSlots[slot]?.history.isValidValue
          if (validate && !validate(value)) period[slot] = null
        }
        rows.push(period)
      }
    }
    return rows
  }

  async function loadHistory(tag: string, plan: HistoryPlan) {
    const current = () => plans.get(tag) === plan
    try {
      // Срок кеша может истечь прямо во время загрузки остальных частей.
      const loaded = new Map<string, HistoryValues[]>()
      // Бои и игроки независимы от метрики. Сначала загружаем их для всех частей;
      // смена метрики переиспользует даже ещё выполняющиеся базовые запросы.
      await Promise.all(plan.parts.map(async part => {
        loaded.set(part.base, await load(part.base, part.cache, plan.concurrency))
      }))
      if (!current()) return
      await Promise.all(plan.parts.map(async part => {
        if (part.metric && loaded.get(part.base)!.length) {
          loaded.set(part.metric, await load(part.metric, part.cache, plan.concurrency))
        }
      }))
      if (!current()) return
      states.set(tag, { status: success, data: cachedHistory(plan.parts, sql => loaded.get(sql))! })
    } catch (reason) {
      if (!current()) return
      console.error(reason)
      states.set(tag, {
        status: { status: error, reason: reason instanceof Error ? reason.message : String(reason) },
        data: [],
      })
    }
  }

  const stop = watch(() => toValue(sources).flatMap(source => {
    const beforeDay = typeof options.beforeDay === 'string' ? options.beforeDay : options.beforeDay(source.filters)
    if (!beforeDay) return []
    const parts = vehicleHistoryQueries(source.filters, source.selection, beforeDay,
      toValue(options.step), source.split ?? null, toValue(options.slot))
    if (options.recentCache) {
      for (const part of parts) if (part.recent) part.cache = options.recentCache
    }
    const queries = parts.map(({ base, metric, cache }) =>
      [historyQueryKey(base, cache), metric ? historyQueryKey(metric, cache) : null])
    return { tag: source.tag, parts, queries, key: JSON.stringify([queries, retries.get(source.tag) ?? 0]) }
  }), histories => {
    const tags = new Set(histories.map(history => history.tag))
    for (const tag of plans.keys()) {
      if (tags.has(tag)) continue
      plans.delete(tag)
      states.delete(tag)
      retries.delete(tag)
    }

    // Один SQL может быть нужен нескольким источникам. Отменяем его только
    // после удаления всех потребителей, включая ожидающие задачи очереди.
    const wanted = new Set(histories.flatMap(history => history.queries.flat()).filter(key => key !== null))
    requests.retain(wanted)

    for (const { tag, key, parts } of histories) {
      if (plans.get(tag)?.key === key) continue
      const plan = { key, parts, concurrency: concurrency.createOrderedGroup() }
      plans.set(tag, plan)
      const cached = cachedHistory(parts)
      if (cached) states.set(tag, { status: success, data: cached })
      else {
        states.set(tag, { status: loading, data: [] })
        void loadHistory(tag, plan)
      }
    }
  }, { immediate: true })

  function retry(tag: string) {
    if (plans.has(tag)) retries.set(tag, (retries.get(tag) ?? 0) + 1)
  }

  onScopeDispose(() => {
    stop()
    plans.clear()
    requests.retain(new Set())
  })

  return { states, retry }
}
