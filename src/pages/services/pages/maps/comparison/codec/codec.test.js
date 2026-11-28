import { describe, expect, test } from 'bun:test'
import { singleRegion } from '@/shared/game/domain/region/regions'
import { comparisonColor } from '../../../shared/comparison/palette'
import '../../../shared/comparison/codec/fixtures/mockCatalogs'
import fixtures from './codec.fixtures.json'

const { deserializeMapSources, serializeMapSources } = await import('./codec')
const { arenaPathCompactor } = await import('@/shared/game/encoding/arenas')
const { vehicleCompactor } = await import('@/shared/game/encoding/vehicles')

function expandTag(compactor, tag, region) {
  const result = compactor.expand(tag, region)
  expect(result.status).toBe('ready')
  return result.value
}

describe('Бинарный кодек сравнения карт', () => {
  for (const { name, compare, context, input, sources, colors } of fixtures.cases) {
    test(name, () => {
      // Эталонное значение compare из JSON фиксирует формат на момент выпуска.
      const decoded = deserializeMapSources(compare, context)
      expect(decoded).toEqual(sources)
      expect(decoded.map(source => comparisonColor(source.color))).toEqual(colors)
      expect(serializeMapSources(sources, context)).toBe(compare)
      if (input) expect(serializeMapSources(input, context)).toBe(compare)

      const original = input ?? sources
      decoded.forEach(({ arenaTag, filters }, index) => {
        const region = singleRegion(filters.regions)
        expect(expandTag(arenaPathCompactor, arenaTag, region)).toBe(original[index].arenaTag)
        const tanks = filters.tankTags.map(tag => expandTag(vehicleCompactor, tag, region)).sort()
        expect(tanks).toEqual([...original[index].filters.tankTags].sort())
      })
    })
  }
})
