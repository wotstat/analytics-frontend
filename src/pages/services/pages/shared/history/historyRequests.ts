import { createQueryCache, query, type CachePolicy, type ConcurrencyGroup, type QueryOptions } from '@/db'
import { resolveCachePolicy } from '@/db/cache'

export type HistoryQuery = { sql: string, cache: CachePolicy }

export function historyQueryKey(sql: string, cache: CachePolicy) {
  return JSON.stringify([sql, resolveCachePolicy(cache)?.key])
}

export function createHistoryRequests<Row>(options: Pick<QueryOptions, 'proxyCache' | 'format' | 'settings'>) {
  const cache = createQueryCache<Row[]>()
  const requests = new Map<string, { controller: AbortController, promise: Promise<Row[]> }>()

  function load(key: string, { sql, cache: policy }: HistoryQuery, concurrency: ConcurrencyGroup) {
    const cached = cache.get(key)
    if (cached) return Promise.resolve(cached)
    const pending = requests.get(key)
    if (pending) return pending.promise

    const controller = new AbortController()
    const promise = query<Row>(sql, {
      ...options, cache: policy, abortSignal: controller.signal, concurrency,
    }).then(({ data, cacheExpiresAt }) => {
      controller.signal.throwIfAborted()
      cache.set(key, data, cacheExpiresAt)
      return data
    }).finally(() => {
      if (requests.get(key)?.controller === controller) requests.delete(key)
    })
    requests.set(key, { controller, promise })
    return promise
  }

  function retain(wanted: ReadonlySet<string>) {
    for (const [key, request] of requests) {
      if (wanted.has(key)) continue
      request.controller.abort()
      requests.delete(key)
    }
  }

  return { load, retain, getCached: cache.get }
}
