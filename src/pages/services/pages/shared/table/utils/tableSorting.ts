import type { ComposableTableKey, ComposableTableSort } from '@/shared/ui/composableTable/types'

export function compareNullableNumbers(left: number | null, right: number | null, ascending: boolean) {
  if (left === null) return right === null ? 0 : 1
  if (right === null) return -1
  return ascending ? left - right : right - left
}

export function toggleTableSort<Key extends ComposableTableKey>(
  orders: readonly ComposableTableSort<Key>[], key: Key, defaultAscending: boolean, multiple: boolean,
): ComposableTableSort<Key>[] {
  const index = orders.findIndex(order => order.key === key)

  if (!multiple) {
    const ascending = orders.length === 1 && index === 0 ? !orders[0].ascending : defaultAscending
    return [{ key, ascending }]
  }

  if (index < 0) return [...orders, { key, ascending: defaultAscending }]
  if (orders[index].ascending !== defaultAscending) return orders.filter((_, position) => position !== index)
  return orders.map((order, position) => position === index ? { key, ascending: !defaultAscending } : order)
}
