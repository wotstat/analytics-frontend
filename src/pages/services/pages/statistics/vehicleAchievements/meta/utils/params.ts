import { firstQueryRegion } from '@/shared/game/domain/region/regionQueryParam'
import { mtNations, wotNations, type Nation } from '@/shared/game/domain/vehicles/nations'
import { regionToGame } from '@/shared/game/domain/wot'
import { readQueryParams } from '@/shared/uiKit/queryStorage/utils/queryParamUtils'
import { achievementFilters, createAchievementQueryParams } from '../../utils/achievementQueryParams'
import { achievements, type AchievementKind } from '../../utils/achievements'
import type { AchievementTankLookup } from './catalog'

const achievementQueryParams = {
  marks: createAchievementQueryParams('marks'),
  mastery: createAchievementQueryParams('mastery'),
}

export function readAchievementTableParams(kind: AchievementKind, url: URL, tanks?: AchievementTankLookup) {
  const params = readQueryParams(achievementQueryParams[kind], url)
  const region = firstQueryRegion(params.regions)
  const tankTag = params.tank ? tanks?.(kind, region)?.bySlug.get(params.tank) : undefined
  const nations: readonly Nation[] = regionToGame(region) === 'mt' ? mtNations : wotNations

  const filters = {
    levels: [...params.levels],
    types: [...params.types],
    nations: [...params.nations].filter(nation => nations.includes(nation)),
    search: params.search,
    onlyActual: params.onlyActual,
    minBattles: params.minBattles,
    minPlayers: params.minPlayers,
    deltaPeriod: params.deltaPeriod,
    sortByDelta: params.sortByDelta,
  }

  return { region, tank: params.tank, tankTag, filters, sort: params.sort, view: params.view }
}

export function readAchievementCompareParams(kind: AchievementKind, url: URL, tankTag?: string) {
  const params = readQueryParams(achievementQueryParams[kind], url)
  const region = firstQueryRegion(params.regions)
  const comparison = tankTag
    ? [{ target: { tank: tankTag }, filters: achievementFilters(region), color: 0, enabled: true }]
    : params.compare
  const sources = comparison.filter(source => source.enabled)
  const regions = [...new Set(sources.flatMap(source => source.filters.regions))]

  return {
    invalidComparison: !comparison.length,
    sources,
    regions,
    region: regions.join(' / ') || region,
    metrics: achievements[kind].slots.filter(slot => params.metrics.has(slot)),
    step: params.step,
    averageWindow: params.averageWindow,
  }
}
