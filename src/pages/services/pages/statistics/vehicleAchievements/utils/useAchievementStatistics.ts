import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import { dateToDbDate, DAY_CACHE, error, loading, query, success, type Status } from '@/db'
import { vehiclesByRegion, vehiclesByTag } from '@/shared/game/domain/vehicles/catalog'
import type { VehicleRegion } from '../../vehicles/filters/types'
import { DAILY_VIEW_HISTORY_CACHE } from '../../vehicles/shared/metricData/utils/historyCache'
import { VEHICLE_STATISTICS_QUERY_OPTIONS } from '../../vehicles/shared/vehicleStatisticsQuery'
import type { AchievementKind, AchievementStatisticsRow } from './achievements'
import { loadAchievementDays, type AchievementDays } from './achievementDays'
import { achievementTankIndex } from './achievementLinks'
import { achievementSampleQuery, achievementStatisticsQuery } from './achievementStatisticsQuery'

type SnapshotRow = Omit<AchievementStatisticsRow, 'tankLevel' | 'tankType' | 'isActual' | 'battles' | 'playerCount'>
type SampleRow = Pick<AchievementStatisticsRow, 'rowKey' | 'battles' | 'playerCount'>
type QueryResult = { status: Status, rows: SnapshotRow[], samples: SampleRow[] }

async function loadSnapshots(kind: AchievementKind, region: VehicleRegion, now: Date, abortSignal: AbortSignal) {
  const days = await loadAchievementDays(kind, now, abortSignal)
  const day = days.published.get(region)
  if (!day) return { days, rows: [] }

  const { data: rows } = await query<SnapshotRow>(achievementStatisticsQuery(kind, region), {
    ...VEHICLE_STATISTICS_QUERY_OPTIONS,
    abortSignal,
    cache: DAY_CACHE,
    settings: { ...VEHICLE_STATISTICS_QUERY_OPTIONS.settings, query_cache_tag: day },
  })
  return { days, rows }
}

export function useAchievementStatistics(kind: AchievementKind, region: Ref<VehicleRegion>) {
  const retry = ref(0)
  const result = shallowRef<QueryResult>({ status: loading, rows: [], samples: [] })
  const days = shallowRef<AchievementDays>()

  watch([region, retry], async ([region], _, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    result.value = { status: loading, rows: [], samples: [] }

    try {
      const now = new Date()
      const [{ days: snapshotDays, rows }, { data: samples }] = await Promise.all([
        loadSnapshots(kind, region, now, controller.signal),
        query<SampleRow>(achievementSampleQuery(region, dateToDbDate(now)), {
          ...VEHICLE_STATISTICS_QUERY_OPTIONS, abortSignal: controller.signal, cache: DAILY_VIEW_HISTORY_CACHE,
        }),
      ])
      if (controller.signal.aborted) return
      if (rows.length > 50000 || samples.length > 50000) throw new Error('Слишком много строк статистики техники')

      days.value = snapshotDays
      result.value = { status: success, rows, samples }
    } catch (reason) {
      if (controller.signal.aborted) return
      console.error(reason)
      result.value = {
        status: { status: error, reason: reason instanceof Error ? reason.message : String(reason) },
        rows: [], samples: [],
      }
    }
  }, { immediate: true })

  const statistics = computed<{ status: Status, data: AchievementStatisticsRow[] }>(() => {
    const { status, rows, samples } = result.value
    const samplesByKey = new Map(samples.map(row => [row.rowKey, row]))
    const latestDay = rows.reduce((latest, row) => row.day > latest ? row.day : latest, '')
    const actualDay = new Date(`${latestDay || '1970-01-01'}T00:00:00Z`)
    actualDay.setUTCDate(actualDay.getUTCDate() - 2)
    const actualFrom = actualDay.toISOString().slice(0, 10)
    const catalog = vehiclesByRegion.value.get(region.value)

    return {
      status,
      data: rows.map<AchievementStatisticsRow>(row => {
        const vehicle = catalog?.get(row.tankTag!) ?? vehiclesByTag.value.get(row.tankTag!)
        const sample = samplesByKey.get(row.rowKey)
        return {
          ...row,
          battles: sample?.battles ?? 0,
          playerCount: sample?.playerCount ?? 0,
          tankLevel: vehicle?.level ?? null,
          tankType: vehicle?.type ?? null,
          isActual: row.day >= actualFrom,
        }
      }),
    }
  })

  const tanks = computed(() => achievementTankIndex(result.value.rows.map(row => row.rowKey)))

  return { statistics, tanks, days, retry: () => retry.value++ }
}
