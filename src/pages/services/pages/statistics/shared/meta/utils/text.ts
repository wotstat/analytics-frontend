const listFormatter = new Intl.ListFormat('ru')
export const list = (values: readonly string[]) => listFormatter.format(values)
export const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)
export const shorten = (value: string, length: number) => {
  if (value.length <= length) return value
  return value.slice(0, length - 1).trimEnd() + '…'
}

export function summarize(values: readonly string[]) {
  let count = Math.min(values.length, 3)
  while (count > 1 && list(values.slice(0, count)).length > 85) count--
  const selected = values.slice(0, count)
  const text = shorten(values.length > count ? selected.join(', ') : list(selected), 85)
  return values.length > count ? `${text} и ещё ${values.length - count}` : text
}
