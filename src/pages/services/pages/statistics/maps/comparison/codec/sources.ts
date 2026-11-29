import { invalid, type Reader, type Writer } from '@/shared/utils/encoding/compactBinary'
import { singleRegion } from '@/shared/game/domain/region/regions'
import { arenaPathCompactor, arenaPathPattern } from '@/shared/game/encoding/arenas'
import { unpackRegionalId } from '@/shared/game/encoding/utils/regionalIdPacking'
import { compactColor, readColor, writeColor } from '../../../shared/comparison/codec/colors'
import { MAX_SOURCES } from '../../../shared/comparison/codec/limits'
import { readSourceVisibility, writeSourceVisibility } from '../../../shared/comparison/codec/sourceVisibility'
import { mapSourceKey, snapshotMapFilters, type SavedMapFilters, type SavedMapSource } from '../mapComparisonState'

export function writeMapSources(output: Writer, sources: readonly SavedMapSource[], references: readonly number[]) {
  const flags = writeSourceVisibility(output, sources)

  sources.forEach((source, index) => {
    const color = compactColor(source.color, index)
    const extras = references[index] * 4 + color.kind
    const tag = source.arenaTag
    const arena = typeof tag === 'string' ? arenaPathCompactor.compact(tag, singleRegion(source.filters.regions)) : tag

    // 0/1 — строковый тег, остальные значения — компактный ID. Младший бит отмечает extras.
    let token = Number(!!extras)
    if (typeof arena === 'number') {
      const numericToken = (arena + 1) * 2 + token
      if (Number.isSafeInteger(numericToken)) token = numericToken
    }
    output.uint(token)
    if (token < 2) {
      if (typeof tag !== 'string' || !arenaPathPattern.test(tag)) return invalid()
      output.string(tag)
    }
    if (!extras) return

    output.uint(extras)
    writeColor(output, color, true)
  })

  return flags
}

export function readMapSources(input: Reader, filters: readonly SavedMapFilters[], flags: number): SavedMapSource[] {
  const visibility = readSourceVisibility(input, flags)
  const sources = new Map<string, SavedMapSource>()
  let index = 0

  while (!input.done) {
    if (index === MAX_SOURCES) return invalid()
    const token = input.uint()
    const arenaTag = token < 2 ? input.string(arenaPathPattern) : Math.floor(token / 2) - 1
    if (typeof arenaTag === 'number' && !unpackRegionalId(Math.floor(arenaTag / 2))) return invalid()

    let filterIndex = 0
    let color: number | string = index
    if (token & 1) {
      const extras = input.uint((filters.length - 1) * 4 + 3)
      if (!extras) return invalid()
      filterIndex = Math.floor(extras / 4)
      const colorKind = extras & 3
      if (colorKind) color = readColor(input, colorKind)
    }

    const sourceFilters = snapshotMapFilters(filters[filterIndex])
    const key = mapSourceKey(arenaTag, sourceFilters)
    sources.set(key, { arenaTag, filters: sourceFilters, color, enabled: visibility.isEnabled(index) })
    index++
  }

  visibility.validateCount(index)
  return [...sources.values()]
}
