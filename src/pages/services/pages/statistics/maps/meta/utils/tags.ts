import type { MetaTags } from '@/meta/utils'
import { singleRegion } from '@/shared/game/domain/region/regions'
import { expandArenaPath } from '@/shared/game/encoding/arenas'
import { unpackRegionalId } from '@/shared/game/encoding/utils/regionalIdPacking'
import { resolveRegionalTag } from '@/shared/game/encoding/utils/regionalTagLookup'
import type { CompactValue } from '@/shared/game/encoding/utils/types'
import type { StatisticsMetaCatalog } from '../../../shared/meta/utils/catalog'
import { modeLabel, periodLabel, regionLabel } from '../../../shared/meta/utils/labels'
import { shorten, summarize } from '../../../shared/meta/utils/text'
import type { SavedMapFilters, SavedMapSource } from '../../comparison/mapComparisonState'
import { mapMetricLabel } from '../../metrics/catalog/mapMetrics'
import { selectMapMetaSlots } from '../table/selectMapMetaSlots'
import { mapComparisonFilterLabels, tankNamesLabel, tankSelectionLabel } from './labels'
import { readMapMetaParams } from './params'

function tags(title: string, description: string): MetaTags {
  return { title, description, imageAlt: title }
}

function localizedName(tag: string, names?: ReadonlyMap<string, string>) {
  const name = names?.get(tag)?.trim()
  if (name && name !== '?empty?') return name
}

function resolveArena(source: SavedMapSource, catalog?: StatisticsMetaCatalog) {
  const result = expandArenaPath(source.arenaTag, singleRegion(source.filters.regions), (value, region) => {
    const id = typeof value === 'number' ? unpackRegionalId(value, region) : undefined
    if (!id || !catalog) return { status: 'unresolved', reason: 'missing' }
    return resolveRegionalTag(catalog.arenaTags, id.id, id.region)
  })
  if (result.status === 'ready') return localizedName(result.value.replace(/^spaces\//, ''), catalog?.arenaNames)
}

function resolveTank(value: CompactValue, region: string | undefined, catalog?: StatisticsMetaCatalog) {
  if (typeof value === 'string') return value
  const id = unpackRegionalId(value, region)
  if (!id || !catalog) return
  const result = resolveRegionalTag(catalog.vehicleTags, id.id, id.region)
  if (result.status === 'ready') return result.value
}

function tankLabel(filters: SavedMapFilters, catalog?: StatisticsMetaCatalog) {
  if (!filters.tankTags.length) return tankSelectionLabel(filters)
  const region = singleRegion(filters.regions)
  const names = filters.tankTags.map(value => {
    const tag = resolveTank(value, region, catalog)
    return tag && localizedName(tag, catalog?.vehicleNames)
  })
  return names.every((name): name is string => Boolean(name)) ? tankNamesLabel(names) : 'Выбранная техника'
}

export function mapsTableMetaTags(url: URL, catalog?: StatisticsMetaCatalog): MetaTags {
  const { table, filters } = readMapMetaParams(url)
  const search = table.search.trim()
  const title = search ? `Статистика карт — ${shorten(search, 60)}` : 'Статистика карт'
  const metrics = selectMapMetaSlots(table).slots.map(slot => mapMetricLabel(slot).toLowerCase())
  const description = [
    `Статистика карт по данным боёв. ${regionLabel(filters)} · ${modeLabel(filters)} · ${periodLabel(table.period).toLowerCase()}`,
    tankLabel(filters, catalog),
    search && `Поиск: «${shorten(search, 60)}»`,
    metrics.length && summarize(metrics),
  ].filter(Boolean).join('. ')
  return tags(title, `${description}.`)
}

export function mapsCompareMetaTags(url: URL, catalog?: StatisticsMetaCatalog): MetaTags {
  const { sources, metric } = readMapMetaParams(url)
  const enabled = sources.filter(source => source.enabled)
  const names = enabled.map(source => resolveArena(source, catalog))
  if (!names.length || !names.every((name): name is string => Boolean(name))) {
    return tags('Статистика карт', 'Сравнение карт и динамика показателей по данным боёв.')
  }

  const presentation = mapComparisonFilterLabels(enabled.map(source => source.filters), filter => tankLabel(filter, catalog))
  const subjects = names.map((name, index) => {
    const details = presentation.sources[index]
    return details ? `${name} (${details})` : name
  })
  const subject = new Set(names).size === 1 && presentation.sources.some(Boolean)
    ? `${names[0]}: ${summarize(presentation.sources)}`
    : summarize(subjects)
  const label = mapMetricLabel(metric)
  const context = [presentation.region, presentation.mode, ...presentation.labels].filter(Boolean).join(' · ')
  return tags(`Статистика карт — ${subject} — ${label}`, `Динамика показателя «${label}»: ${summarize(subjects)}. ${context}.`)
}
