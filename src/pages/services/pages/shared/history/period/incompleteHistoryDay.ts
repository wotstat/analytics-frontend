import { hasServerOutageOver } from '@/shared/wotstat/serverOutages'
import type { HistoryStep } from './historyStep'

const INCOMPLETE_DAY_THRESHOLD_MS = 3 * 60 * 60 * 1000

export function isIncompleteHistoryDay(day: string, step: HistoryStep) {
  return step === 'day' && hasServerOutageOver(day, INCOMPLETE_DAY_THRESHOLD_MS)
}
