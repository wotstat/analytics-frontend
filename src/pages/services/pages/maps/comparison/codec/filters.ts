import { invalid, Writer, type Reader } from '@/shared/utils/encoding/compactBinary'
import { sameSet } from '@/shared/utils/collections'
import { singleRegion } from '@/shared/game/domain/region/regions'
import { vehicleCompactor } from '@/shared/game/encoding/vehicles'
import { queryRegionMask, vehicleLevelMask, vehicleTypeMask } from '@/shared/game/encoding/masks'
import { unpackRegionalId } from '@/shared/game/encoding/utils/regionalIdPacking'
import { binaryLimits, MAX_ITEMS } from '../../../shared/comparison/codec/limits'
import { readBattleModes, writeBattleModes } from '../../../shared/comparison/codec/battleModes'
import { mapTankTagPattern } from '../../filters/mapFilters'
import { snapshotMapFilters, type SavedMapFilters } from '../mapComparisonState'

function filterMask(filters: SavedMapFilters, base: SavedMapFilters) {
  return Number(!sameSet(filters.regions, base.regions))
    | Number(!sameSet(filters.battleModes, base.battleModes)) << 1
    | Number(!sameSet(filters.tankTags, base.tankTags)) << 2
    | Number(!sameSet(filters.tankTypes, base.tankTypes)) << 3
    | Number(!sameSet(filters.tankLevels, base.tankLevels)) << 4
}

function compactTankTags(tags: SavedMapFilters['tankTags'], region?: string) {
  return tags.map(tag => typeof tag === 'string' ? vehicleCompactor.compact(tag, region) : tag)
}

export function encodeMapFilters(filters: SavedMapFilters, base: SavedMapFilters) {
  const region = singleRegion(filters.regions)
  const fields = snapshotMapFilters({ ...filters, tankTags: compactTankTags(filters.tankTags, region) })
  // Один и тот же ID в двух регионах может обозначать разные теги. Сравниваем в регионе источника.
  const flags = filterMask(fields, { ...base, tankTags: compactTankTags(base.tankTags, region) })
  if (!flags) return

  const output = new Writer(binaryLimits)
  output.uint(flags)
  if (flags & 1) output.uint(queryRegionMask.compact(fields.regions))
  if (flags & 2) writeBattleModes(output, fields.battleModes)
  if (flags & 4) output.list(fields.tankTags, tag => output.atom(tag), MAX_ITEMS)
  if (flags & 8) output.uint(vehicleTypeMask.compact(fields.tankTypes))
  if (flags & 16) output.uint(vehicleLevelMask.compact(fields.tankLevels))
  return output.finish()
}

export function readMapFilters(input: Reader, base: SavedMapFilters, flags = input.uint(31)): SavedMapFilters {
  if (!flags || flags > 31) return invalid()

  const filters = snapshotMapFilters(base)
  if (flags & 1) filters.regions = queryRegionMask.expand(input.uint())
  if (flags & 2) filters.battleModes = readBattleModes(input)
  if (flags & 4) filters.tankTags = input.list(() => {
    const tag = input.atom()
    if (typeof tag === 'number') {
      if (!unpackRegionalId(tag)) return invalid()
      return tag
    }
    if (!mapTankTagPattern.test(tag)) return invalid()
    return tag
  }, MAX_ITEMS)
  if (flags & 8) filters.tankTypes = vehicleTypeMask.expand(input.uint())
  if (flags & 16) filters.tankLevels = vehicleLevelMask.expand(input.uint())
  return snapshotMapFilters(filters)
}
