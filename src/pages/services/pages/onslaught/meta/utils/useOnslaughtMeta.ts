import { ref, shallowRef } from 'vue'
import { dateToDbDate, query } from '@/db'
import { useMetaReady } from '@/meta/cards/useMetaReady'
import type { RenderContext } from '@/meta/utils'
import { getOnslaughtSeasonInterval } from '../../shared/utils/seasons'
import { readOnslaughtParams, type OnslaughtMetaPeriod } from './params'
import { onslaughtSeasons } from './seasons'

export function useOnslaughtMeta(
  context: RenderContext,
  load?: (params: OnslaughtMetaPeriod, signal: AbortSignal) => Promise<void>,
) {
  const url = new URL(context.url)
  const params = shallowRef(readOnslaughtParams(url))
  const state = ref<'loading' | 'ready' | 'empty' | 'error'>('loading')

  useMetaReady(async ({ signal }) => {
    try {
      const seasons = await onslaughtSeasons.load({ query, signal })
      params.value = readOnslaughtParams(url, seasons)

      const season = seasons.find(item => item.region === params.value.region && item.season === params.value.season)
      const interval = getOnslaughtSeasonInterval(season)
      if (!interval) {
        state.value = 'empty'
        return
      }

      const startDate = dateToDbDate(interval.start)
      const endDate = dateToDbDate(interval.end)
      await load?.({ ...params.value, startDate, endDate }, signal)
      state.value = 'ready'
    } catch (error) {
      state.value = 'error'
      throw error
    }
  })

  return { params, state }
}
