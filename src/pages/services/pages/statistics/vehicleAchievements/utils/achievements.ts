import type { Slot } from '../../vehicles/metrics/catalog/vehicleMetrics'
import type { VehicleStatistics } from '../../vehicles/shared/types'
import { achievementLatestTables, type AchievementKind } from './achievementLinks'

export type { AchievementKind } from './achievementLinks'
export const achievementSampleDays = 30

export const achievementViews = ['table', 'intervals'] as const
export type AchievementView = typeof achievementViews[number]
export const achievementViewLabels: Record<AchievementView, string> = {
  table: 'Таблица',
  intervals: 'Интервалы',
}

export const achievementDeltaPeriods = ['day', 'week', 'month', 'quarter', 'half-year', 'year'] as const
export type AchievementDeltaPeriod = typeof achievementDeltaPeriods[number]
export type AchievementDeltaSelection = 'none' | AchievementDeltaPeriod
export type AchievementStatisticsRow = VehicleStatistics
  & Partial<Record<`${Slot}_delta_${AchievementDeltaPeriod}`, number | null>>

export function achievementDelta(row: AchievementStatisticsRow, slot: Slot, period: AchievementDeltaSelection) {
  return period === 'none' ? null : row[`${slot}_delta_${period}`] ?? null
}

type AchievementDefinition = {
  latestTable: string
  historyTable: string
  slots: readonly Slot[]
  defaultSortSlot: Slot
}

export const achievements: Record<AchievementKind, AchievementDefinition> = {
  marks: {
    latestTable: achievementLatestTables.marks,
    historyTable: 'MoeInfo',
    slots: ['marks_p100', 'marks_p95', 'marks_p85', 'marks_p65'],
    defaultSortSlot: 'marks_p95',
  },
  mastery: {
    latestTable: achievementLatestTables.mastery,
    historyTable: 'MasteryInfo',
    slots: ['mastery_p99', 'mastery_p95', 'mastery_p80', 'mastery_p50'],
    defaultSortSlot: 'mastery_p99',
  },
}
