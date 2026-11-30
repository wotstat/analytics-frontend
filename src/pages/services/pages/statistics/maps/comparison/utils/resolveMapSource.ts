import { singleRegion } from '@/shared/game/domain/region/regions'
import { arenaPathCompactor } from '@/shared/game/encoding/arenas'
import { vehicleCompactor } from '@/shared/game/encoding/vehicles'
import type { Expansion } from '@/shared/game/encoding/utils/types'
import { comparisonColor } from '../../../shared/comparison/palette'
import type { MapFilters } from '../../filters/mapFilters'
import { mapSourceKey, snapshotMapFilters, type SavedMapSource } from '../mapComparisonState'

type MapSourceResolution = 'loading' | 'missing' | 'error'

export type MapComparisonSource = {
  tag: string
  arenaTag: string | null
  filters: MapFilters
  color: string
  enabled: boolean
  name: string
  resolution?: MapSourceResolution
}

export function resolveMapSource(source: SavedMapSource): Omit<MapComparisonSource, 'name'> {
  const region = singleRegion(source.filters.regions)
  const arena = arenaPathCompactor.expand(source.arenaTag, region)
  const tanks = source.filters.tankTags.map((tag): Expansion => {
    if (typeof tag === 'string') return { status: 'ready', value: tag }
    return vehicleCompactor.expand(tag, region)
  })
  const results = [arena, ...tanks]
  const missing = results.find(result => result.status === 'unresolved')
  const filters = snapshotMapFilters({
    ...source.filters,
    tankTags: tanks.flatMap(tank => tank.status === 'ready' ? [tank.value] : []),
  })

  const base = {
    tag: mapSourceKey(source.arenaTag, source.filters),
    filters,
    color: comparisonColor(source.color),
    enabled: source.enabled,
  }
  if (missing) return { ...base, arenaTag: null, resolution: missing.reason === 'error' ? 'error' : 'missing' }
  if (arena.status !== 'ready' || tanks.some(tank => tank.status === 'loading')) {
    return { ...base, arenaTag: null, resolution: 'loading' }
  }
  return { ...base, arenaTag: arena.value }
}
