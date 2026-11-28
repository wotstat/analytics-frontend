import { uniqueSorted } from '@/shared/utils/collections'
import type { CompactValue } from '@/shared/game/encoding/utils/types'
import type { MapFilters } from '../filters/mapFilters'

type ComparisonFilters<Tag extends CompactValue> = Omit<MapFilters, 'tankTags'> & { tankTags: Tag[] }
export type SavedMapFilters = ComparisonFilters<CompactValue>

export type SavedMapSource = {
  arenaTag: CompactValue
  filters: SavedMapFilters
  color: number | string
  enabled: boolean
}

export function snapshotMapFilters<Tag extends CompactValue>(filters: ComparisonFilters<Tag>): ComparisonFilters<Tag> {
  return {
    regions: uniqueSorted(filters.regions),
    battleModes: uniqueSorted(filters.battleModes),
    tankTags: uniqueSorted(filters.tankTags),
    tankTypes: filters.tankTags.length ? [] : uniqueSorted(filters.tankTypes),
    tankLevels: filters.tankTags.length ? [] : uniqueSorted(filters.tankLevels),
  }
}

export function mapSourceKey(arenaTag: CompactValue, filters: SavedMapFilters) {
  return JSON.stringify([arenaTag, filters])
}
