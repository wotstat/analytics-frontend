import { computed, toValue, type MaybeRefOrGetter } from 'vue'

// Apple System Colors (Default dark): red, orange, yellow, green, cyan, purple.
// https://developer.apple.com/design/human-interface-guidelines/color#Specifications
const valueBarColors = ['#ff4245', '#ffd600', '#30d158']
const extendedValueBarColors = ['#ff4245', '#ff9230', '#ffd600', '#30d158', '#3cd3fe', '#db34f2']

export function useMetricValueBars<Row, Key>(
  rows: MaybeRefOrGetter<readonly Row[]>,
  metrics: MaybeRefOrGetter<readonly Key[]>,
  metricValue: (row: Row, metric: Key) => number | null | undefined,
  options: { enabled: MaybeRefOrGetter<boolean>, extendedPalette: MaybeRefOrGetter<boolean> },
) {
  const metricRanges = computed(() => {
    const ranges = new Map<Key, { min: number, max: number }>()
    if (!toValue(options.enabled)) return ranges

    // Диапазон охватывает все отфильтрованные строки, включая ещё не показанные.
    const filteredRows = toValue(rows)
    for (const metric of toValue(metrics)) {
      let min = Infinity
      let max = -Infinity

      for (const row of filteredRows) {
        const value = metricValue(row, metric)
        if (value == null || !Number.isFinite(value)) continue
        min = Math.min(min, value)
        max = Math.max(max, value)
      }

      if (min !== Infinity) ranges.set(metric, { min, max })
    }

    return ranges
  })

  return (row: Row, metric: Key) => {
    const range = metricRanges.value.get(metric)
    const value = metricValue(row, metric)
    if (!range || value == null || !Number.isFinite(value)) return

    // При одинаковых значениях выделять минимум или максимум не нужно.
    const progress = range.max === range.min ? 0.5 : (value - range.min) / (range.max - range.min)
    const colors = toValue(options.extendedPalette) ? extendedValueBarColors : valueBarColors
    const colorPosition = progress * (colors.length - 1)
    const colorIndex = Math.min(Math.floor(colorPosition), colors.length - 2)
    const colorMix = (colorPosition - colorIndex) * 100

    return {
      '--value-bar-height': `${progress * 100}%`,
      '--value-bar-color': `color-mix(in oklab, ${colors[colorIndex]}, ${colors[colorIndex + 1]} ${colorMix}%)`,
    }
  }
}
