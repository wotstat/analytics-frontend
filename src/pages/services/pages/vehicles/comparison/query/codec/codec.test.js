import { describe, expect, test } from 'bun:test'
import { comparisonColor } from '../../../../shared/comparison/palette'
import '../../../../shared/comparison/codec/fixtures/mockCatalogs'
import fixtures from './codec.fixtures.json'

const { deserializeComparison } = await import('./codec')
const { serializeComparison } = await import('./serialize')

describe('compare v1: совместимость сохранённых ссылок', () => {
  for (const { name, compare, context, input, sources, colors } of fixtures.cases) {
    test(name, () => {
      // Ожидания хранятся в JSON, а не вычисляются обратным вызовом кодека.
      const decoded = deserializeComparison(compare, context)
      expect(decoded).toEqual(sources)
      expect(decoded.map(source => comparisonColor(source.color))).toEqual(colors)
      expect(serializeComparison(sources, context)).toBe(compare)
      if (input) expect(serializeComparison(input, context)).toBe(compare)
    })
  }
})
