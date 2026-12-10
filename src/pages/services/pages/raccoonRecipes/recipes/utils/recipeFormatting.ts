import type { RecipeChanceChange, RecipeChanceSample } from '../../utils/recipesQuery'

export type RaidDurationPrecision = 'seconds' | 'hours'

const secondsPerHour = 3600

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

const fractionalChanceFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
  roundingMode: 'trunc',
})

const wholeChanceFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
})

const confirmedChangeDate = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow',
})
const detectedChangeDate = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric', month: 'long', timeZone: 'Europe/Moscow',
})

export function formatChanceChangeDate(changedAt: number, confirmed: boolean) {
  const date = changedAt * 1000
  return confirmed ? `${confirmedChangeDate.format(date)} МСК` : detectedChangeDate.format(date)
}

export function formatDiscoveryDate(date: Date) {
  return dateFormatter.format(date).replace(',', '')
}

export function formatRaidDuration(seconds: number) {
  const total = Math.round(seconds)
  const hours = Math.floor(total / secondsPerHour)
  const minutes = Math.floor(total / 60) % 60
  const remainder = total % 60

  const parts = [hours && `${hours} ч`, minutes && `${minutes} мин`, remainder && `${remainder} с`]
  return parts.filter(Boolean).join(' ') || '0 с'
}

export function formatRaidDurationRange(
  minDuration: number,
  maxDuration: number,
  precision: RaidDurationPrecision = 'seconds',
) {
  if (precision === 'hours') {
    const minHours = Math.round(minDuration / secondsPerHour)
    const maxHours = Math.round(maxDuration / secondsPerHour)
    return minHours === maxHours ? `${minHours} ч` : `${minHours}–${maxHours} ч`
  }

  const min = formatRaidDuration(minDuration)
  const max = formatRaidDuration(maxDuration)
  return min === max ? min : `${min} – ${max}`
}

export function formatOutcomeChance({ raids, total }: RecipeChanceSample) {
  return formatChancePercent(100 * raids / total)
}

export function formatChanceComparison(change: RecipeChanceChange) {
  const before = formatOutcomeChance(change.before)
  const after = formatOutcomeChance(change.after)
  const delta = 100 * (change.after.raids / change.after.total - change.before.raids / change.before.total)
  return { before, after, delta: before === after ? undefined : delta }
}

export function formatChancePercent(value: number) {
  return `${formatChanceValue(value)}%`
}

export function formatChanceValue(value: number) {
  const formatter = Math.abs(value) < 10 ? fractionalChanceFormatter : wholeChanceFormatter
  return formatter.format(value)
}
