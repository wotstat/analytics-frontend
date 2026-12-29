import { dateToDbDate, DEFAULT_CACHE, query, SHORT_CACHE } from '@/db'
import { historyDayStart, historyDayString, nextHistoryPeriod, type HistoryStep } from '../../shared/history/period/historyStep'
import type { VehicleRegion } from '../../vehicles/filters/types'
import { VEHICLE_STATISTICS_QUERY_OPTIONS } from '../../vehicles/shared/vehicleStatisticsQuery'
import type { AchievementKind } from './achievements'
import { achievementDaysQuery } from './achievementStatisticsQuery'

export type AchievementDays = {
  today: string
  published: ReadonlyMap<VehicleRegion, string>
}

const currentDays = new Map<AchievementKind, AchievementDays>()

export function achievementHistoryDay(days: AchievementDays | undefined, region: VehicleRegion, step: HistoryStep) {
  if (!days) return
  const published = days.published.get(region)
  if (!published || published >= days.today) return days.today
  // Дневной график включает выбранный день, а недели и месяцы берутся до указанной даты.
  if (step === 'day') return published
  return historyDayString(nextHistoryPeriod(historyDayStart(published), 'day'))
}

export async function loadAchievementDays(kind: AchievementKind, now: Date, abortSignal: AbortSignal) {
  const today = dateToDbDate(now)
  const current = currentDays.get(kind)
  if (current?.today === today) return current

  // Загрузчик проверяет API в начале каждого чётного часа UTC, регионы обновляются по очереди.
  const hour = now.getUTCHours()
  const cache = hour % 2 === 0 && now.getUTCMinutes() < 2 ? SHORT_CACHE : DEFAULT_CACHE
  const { data } = await query<{ region: VehicleRegion, day: string }>(achievementDaysQuery(kind), {
    ...VEHICLE_STATISTICS_QUERY_OPTIONS, cache, abortSignal,
  })
  const days = { today, published: new Map(data.map(row => [row.region, row.day])) }
  if (data.length && data.every(row => row.day >= today)) currentDays.set(kind, days)
  return days
}
