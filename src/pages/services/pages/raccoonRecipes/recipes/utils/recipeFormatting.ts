import { formatResourceAmount, getResource } from '../../resources/resourceCatalog'
import type { RaidResource } from '../../utils/recipesQuery'

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

const chanceFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
})

const chanceFormatterLong = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 3,
})

const chanceFormatterShort = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
})

export function formatRecipeResource([kind, tag, amount, , , variant]: RaidResource) {
  const resource = getResource(tag, kind, variant)
  return {
    kind,
    tag,
    variant,
    label: resource.label,
    hasIcon: Boolean(resource.icon || resource.vehicleName),
    quantity: formatResourceAmount(amount, resource, { showSingle: true }),
  }
}

export function formatDiscoveryDate(date: Date) {
  return dateFormatter.format(date).replace(',', '')
}

export function formatRaidDuration(seconds: number) {
  const total = Math.round(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor(total / 60) % 60
  const remainder = total % 60

  const parts = [hours && `${hours} ч`, minutes && `${minutes} мин`, remainder && `${remainder} с`]
  return parts.filter(Boolean).join(' ') || '0 с'
}

export function formatRaidDurationRange(minDuration: number, maxDuration: number) {
  const min = formatRaidDuration(minDuration)
  const max = formatRaidDuration(maxDuration)
  return min === max ? min : `${min} – ${max}`
}

export function formatOutcomeChance(count: number, total: number) {
  const chance = 100 * count / total

  if (chance < 1) return `${chanceFormatterLong.format(chance)}%`
  if (chance < 10) return `${chanceFormatter.format(chance)}%`
  if (chance < 90 && chance > 10) return `${chanceFormatterShort.format(chance)}%`
  return `${chanceFormatter.format(chance)}%`
}
