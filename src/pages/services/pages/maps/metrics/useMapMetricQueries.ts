import { computed, onScopeDispose, shallowReactive, toValue, watch, type MaybeRefOrGetter } from 'vue'
import { createConcurrencyGroup, error, isErrorStatus, loading, mergeStatuses, success, type CachePolicy, type Status } from '@/db'
import { createHistoryRequests, historyQueryKey } from '../../shared/history/historyRequests'
import { MAP_STATISTICS_QUERY_OPTIONS } from './mapStatisticsQuery'

type MetricQuery = { sql: string, cache?: CachePolicy }
type MetricState<Row> = { status: Status, data?: readonly Row[] }

export function useMapMetricQueries<Row>(queries: MaybeRefOrGetter<readonly MetricQuery[]>, concurrencyLimit = 1) {
  const states = shallowReactive(new Map<string, MetricState<Row>>())
  const concurrency = createConcurrencyGroup(concurrencyLimit)
  const requests = createHistoryRequests<Row>(MAP_STATISTICS_QUERY_OPTIONS)

  const keys = computed(() => new Map(toValue(queries).map(request => [
    request, historyQueryKey(request.sql, request.cache ?? MAP_STATISTICS_QUERY_OPTIONS.cache),
  ])))

  const statuses = computed(() => [...keys.value.values()].map(key => states.get(key)?.status ?? loading))
  const status = computed(() => mergeStatuses(...statuses.value))
  const completed = computed(() => statuses.value.filter(status => status === success).length)

  function getResult(request: MetricQuery) {
    const key = keys.value.get(request)
    return key === undefined ? undefined : states.get(key)
  }

  async function load(key: string, { sql, cache = MAP_STATISTICS_QUERY_OPTIONS.cache }: MetricQuery) {
    const cached = requests.getCached(key)
    if (cached) {
      states.set(key, { status: success, data: cached })
      return
    }

    const pending: MetricState<Row> = { status: loading }
    states.set(key, pending)

    try {
      const data = await requests.load(key, { sql, cache }, concurrency)
      if (states.get(key) === pending) states.set(key, { status: success, data })
    } catch (reason) {
      if (states.get(key) !== pending) return
      console.error(reason)
      states.set(key, { status: { status: error, reason: reason instanceof Error ? reason.message : String(reason) } })
    }
  }

  watch(keys, keys => {
    const wanted = new Set(keys.values())
    requests.retain(wanted)
    for (const key of states.keys()) {
      if (!wanted.has(key)) states.delete(key)
    }

    for (const [request, key] of keys) {
      if (!states.has(key)) void load(key, request)
    }
  }, { immediate: true })

  function retryQueries(selected: Iterable<MetricQuery> = keys.value.keys()) {
    for (const request of selected) {
      const key = keys.value.get(request)
      if (key === undefined || !isErrorStatus(states.get(key)?.status ?? loading)) continue
      void load(key, request)
    }
  }

  onScopeDispose(() => {
    states.clear()
    requests.retain(new Set())
  })

  return { getResult, status, completed, retryQueries }
}
