import { computed } from 'vue'
import { DAILY_CACHE, queryAsync, type Status } from '@/db'
import { LOCALE, localizationRegionsSql, localizationRegionPrioritySql } from '@/shared/i18n/localization'
import { isLiveRegion } from '../region/regions'
import { regionToGame, type GameVendor } from '../wot'
import type { Nation } from './nations'
import type { VehicleType } from './types'

export type CatalogVehicle = {
  region: string
  tag: string
  id: string | undefined
  nation: Nation
  type: VehicleType | 'unknown'
  level: number
  name: string
  short: string
  hasBattleResults: boolean
  hasRandomBattles: boolean
}

export type SelectableVehicle = CatalogVehicle & { type: VehicleType }

// Витрина результатов добавляет архивные машины и дополняет метаданные клиента.
const catalogQuery = `
with
  vehicles as (
    select region, tag,
      argMax(info, tuple(info.1 != 'unknown' and info.2 between 1 and 11, isFromClient)) as metadata,
      max(hasBattleResults) as hasBattleResults,
      max(hasRandomBattles) as hasRandomBattles
    from (
      select region, tag,
        tuple(transform(type, ['heavyTank', 'mediumTank', 'lightTank', 'AT-SPG'], ['HT', 'MT', 'LT', 'AT']), level) as info,
        true as isFromClient, false as hasBattleResults, false as hasRandomBattles
      from VehiclesLatest
      union all
      select region, tankTag as tag,
        argMax(tuple(tankType, tankLevel), tuple(tankType != 'unknown' and tankLevel between 1 and 11, day)) as info,
        false as isFromClient, true as hasBattleResults, max(battleMode = 'REGULAR') as hasRandomBattles
      from PlayerBattleDailyStatistics
      where notEmpty(tankTag) and battles > 0
      group by region, tankTag
    )
    group by region, tag
  ),
  locales as (
    select tag,
      argMax(name, ${localizationRegionPrioritySql}) as name,
      argMax(shortName, ${localizationRegionPrioritySql}) as short
    from VehiclesLocalizationDictionary
    where region in (${localizationRegionsSql}) and locale = '${LOCALE}'
    group by tag
  )
select region, tag, metadata.1 as type, metadata.2 as level, splitByChar(':', tag)[1] as nation, name, short,
  hasBattleResults, hasRandomBattles
from vehicles
left any join locales using tag
order by ${localizationRegionPrioritySql} desc, region, tag
`

const catalogResult = queryAsync<Omit<CatalogVehicle, 'id'>>(catalogQuery, {
  cache: DAILY_CACHE, proxyCache: true, format: 'JSONCompact',
})

export const vehicleCatalog = computed<{ status: Status, data: CatalogVehicle[] }>(() => ({
  status: catalogResult.value.status,
  data: catalogResult.value.data.map(vehicle => ({ ...vehicle, id: vehicleTagId(vehicle.tag) })),
}))

// G02_A20 → G2: ведущий ноль в полном теге не является частью числового ID.
function vehicleTagId(tag: string): string | undefined {
  const match = /^[^:]+:([A-Za-z]+)(\d+)_/.exec(tag)
  return match ? `${match[1]}${Number(match[2])}` : undefined
}

export const vehiclesForSelection = computed(() => {
  const vehicles = vehicleCatalog.value.data
  const playedGamesByTag = new Map<string, Set<GameVendor>>()
  for (const vehicle of vehicles) {
    if (!vehicle.hasBattleResults) continue
    let games = playedGamesByTag.get(vehicle.tag)
    if (!games) playedGamesByTag.set(vehicle.tag, games = new Set())
    // Пустой набор означает, что у машины есть результаты только на тестовых серверах.
    if (isLiveRegion(vehicle.region)) games.add(regionToGame(vehicle.region))
  }

  return vehicles.flatMap(vehicle => {
    if (!isLiveRegion(vehicle.region)) return []
    const playedGames = playedGamesByTag.get(vehicle.tag)
    const hasBattleResults = playedGames?.has(regionToGame(vehicle.region)) ?? false
    if (playedGames && !hasBattleResults) return []
    return [{ ...vehicle, hasBattleResults }]
  })
})

export const selectableVehicles = computed(() => vehiclesForSelection.value
  .filter((vehicle): vehicle is SelectableVehicle => vehicle.type !== 'unknown' && vehicle.level >= 1 && vehicle.level <= 11)
)

// SQL располагает строки по приоритету локализации, поэтому первый регион предпочтительный.
export const vehiclesByTag = computed(() => {
  const map = new Map<string, CatalogVehicle>()
  for (const vehicle of vehicleCatalog.value.data) if (!map.has(vehicle.tag)) map.set(vehicle.tag, vehicle)
  return map
})

export const vehiclesByRegion = computed(() => {
  const map = new Map<string, Map<string, CatalogVehicle>>()
  for (const vehicle of vehicleCatalog.value.data) {
    let region = map.get(vehicle.region)
    if (!region) map.set(vehicle.region, region = new Map())
    region.set(vehicle.tag, vehicle)
  }
  return map
})
