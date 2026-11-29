import { DAILY_CACHE, IMMUTABLE_CACHE, type CachePolicy } from '@/db/cache'
import { historyPeriodStart, type HistoryStep } from './historyStep'

export type HistoryRange = { from: string | null, until: string, recent: boolean, cache: CachePolicy }

export function historyRanges(beforeDay: string, step: HistoryStep): HistoryRange[] {
  // Границы недель сдвигаются к понедельнику, чтобы каждый период считался целиком в одном запросе.
  const year = historyPeriodStart(`${beforeDay.slice(0, 4)}-01-01`, step)
  const month = historyPeriodStart(`${beforeDay.slice(0, 7)}-01`, step)
  const until = historyPeriodStart(beforeDay, step)

  const ranges: HistoryRange[] = [{ from: null, until: year, recent: false, cache: IMMUTABLE_CACHE }]
  if (year < month) ranges.push({ from: year, until: month, recent: false, cache: IMMUTABLE_CACHE })
  if (month < until) ranges.push({ from: month, until, recent: true, cache: DAILY_CACHE })
  return ranges
}
