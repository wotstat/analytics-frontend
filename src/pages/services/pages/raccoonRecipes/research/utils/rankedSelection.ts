// Для первых N карточек достаточно хранить N лучших разных групп.
// Если групп меньше N, свободные места заполняют повторы в порядке их ранга.
export function rankedSelection<T>(limit: number, groupBy?: (item: T) => string | number) {
  type Entry = { item: T, rank: number }
  let entries: Entry[] = []
  let threshold = Infinity
  let total = 0

  function trim() {
    entries.sort((a, b) => a.rank - b.rank)
    if (groupBy) {
      const seen = new Set<string | number>()
      const first: Entry[] = []
      const rest: Entry[] = []
      for (const entry of entries) {
        const group = groupBy(entry.item)
        if (seen.has(group)) rest.push(entry)
        else first.push(entry)
        seen.add(group)
        if (first.length === limit) break
      }
      entries = first.concat(rest.slice(0, limit - first.length))
      if (first.length < limit) return
    } else {
      if (entries.length < limit) return
      entries.length = limit
    }
    threshold = entries[limit - 1].rank
  }

  return {
    add: (item: T, rank: number) => {
      total++
      if (rank >= threshold) return
      entries.push({ item, rank })
      // Отсеиваем хвост порциями, не сортируя весь каталог.
      if (entries.length === 2 * limit) trim()
    },
    result: () => {
      trim()
      return { list: entries.map(entry => entry.item), total }
    },
  }
}
