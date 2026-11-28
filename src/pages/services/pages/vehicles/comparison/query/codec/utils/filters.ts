import { queryRegionMask } from '@/shared/game/encoding/masks'
import { Writer, invalid, type Reader } from '@/shared/utils/encoding/compactBinary'
import { sameSet, uniqueSorted } from '@/shared/utils/collections'
import type { TagCompactor } from '@/shared/game/encoding/utils/types'
import { unpackRegionalId } from '@/shared/game/encoding/utils/regionalIdPacking'
import { singleRegion } from '@/shared/game/domain/region/regions'
import type { VehicleFilters } from '../../../../filters/types'
import type { SavedComparisonFilters } from '../../state'
import { snapshotComparisonFilters } from '../../../utils/comparisonFilters'
import { binaryLimits, MAX_ITEMS } from '../../../../../shared/comparison/codec/limits'
import { readBattleModes, writeBattleModes } from '../../../../../shared/comparison/codec/battleModes'

const platoons = ['any', 'solo', 'duo', 'trio', 'large'] as const
const results = ['any', 'win', 'loss', 'draw'] as const
const battleLevels = ['any', 'same', 'top', 'middle', 'bottom'] as const
function filterMask(filters: SavedComparisonFilters, base: VehicleFilters) {
  return Number(!sameSet(filters.regions, base.regions))
    | Number(!sameSet(filters.battleModes, base.battleModes)) << 1
    | Number(!sameSet(filters.arenas, base.arenas)) << 2
    | Number(filters.platoon !== base.platoon) << 3
    | Number(filters.result !== base.result) << 4
    | Number(filters.battleLevel !== base.battleLevel) << 5
}

export function encodeVehicleFilters(filters: SavedComparisonFilters, base: VehicleFilters, arenaCompactor: TagCompactor): Uint8Array | undefined {
  const region = singleRegion(filters.regions)
  const normalized = {
    ...filters,
    arenas: filters.arenas.map(value => {
      const expanded = arenaCompactor.expand(value, region)
      return expanded.status === 'ready' ? expanded.value : value
    }),
  }
  const flags = filterMask(normalized, base)
  if (!flags) return undefined

  const output = new Writer(binaryLimits)
  output.uint(flags)
  if (flags & 1) output.uint(queryRegionMask.compact(normalized.regions))
  if (flags & 2) writeBattleModes(output, normalized.battleModes)
  if (flags & 4) output.list(uniqueSorted(normalized.arenas), arena => {
    output.atom(typeof arena === 'number' ? arena : arenaCompactor.compact(arena, region))
  }, MAX_ITEMS)
  if (flags & 8) output.uint(platoons.indexOf(normalized.platoon))
  if (flags & 16) output.uint(results.indexOf(normalized.result))
  if (flags & 32) output.uint(battleLevels.indexOf(normalized.battleLevel))
  return output.finish()
}

export function readVehicleFilters(input: Reader, base: VehicleFilters, flags = input.uint(63)): SavedComparisonFilters {
  const filters: SavedComparisonFilters = snapshotComparisonFilters(base)
  if (flags & 1) filters.regions = queryRegionMask.expand(input.uint())
  if (flags & 2) filters.battleModes = readBattleModes(input)
  if (flags & 4) filters.arenas = input.list(() => {
    const value = input.atom()
    if (typeof value === 'number' && !unpackRegionalId(value)) return invalid()
    if (typeof value === 'string' && !/^[\w-]+$/.test(value)) return invalid()
    return value
  }, MAX_ITEMS)
  if (flags & 8) filters.platoon = platoons[input.uint(platoons.length - 1)]
  if (flags & 16) filters.result = results[input.uint(results.length - 1)]
  if (flags & 32) filters.battleLevel = battleLevels[input.uint(battleLevels.length - 1)]
  return filters
}
