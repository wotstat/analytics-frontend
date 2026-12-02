const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeZone: 'Europe/Moscow',
})

const chanceFormatter = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 3,
})

export function formatDiscoveryDate(date: Date) {
  return dateFormatter.format(date)
}

export function formatRaidDuration(seconds: number) {
  const total = Math.round(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor(total / 60) % 60
  const remainder = total % 60

  const parts = [hours && `${hours} ч`, minutes && `${minutes} мин`, remainder && `${remainder} с`]
  return parts.filter(Boolean).join(' ') || '0 с'
}

export function formatOutcomeChance(count: number, total: number) {
  return `${chanceFormatter.format(count / total * 100)}%`
}
