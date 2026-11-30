import { computed, type Ref } from 'vue'
import { battleModeSelection } from '@/shared/game/domain/battleModes/battleModeSelection'
import { getArenaName, getTankName } from '@/shared/i18n/i18n'
import { useQueryStorage } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { romanNumberProcessor } from '@/shared/utils/processors/processors'
import { sameSet } from '@/shared/utils/collections'
import { comparisonColor } from '../../shared/comparison/palette'
import { comparisonAnnotationKeys, comparisonAnnotationState } from '../../shared/comparison/annotations'
import type { MapFilters } from '../filters/mapFilters'
import { mapComparisonParams } from './utils/mapComparisonParams'
import { resolveMapSource, type MapComparisonSource } from './utils/resolveMapSource'
import { mapSourceKey, snapshotMapFilters, type SavedMapSource } from './mapComparisonState'

function comparisonName(arenaTag: string, filters: MapFilters, different: ReadonlySet<keyof MapFilters>) {
  const region = different.has('regions') ? `[${filters.regions.join(', ') || 'Нет регионов'}] ` : ''
  const labels = [region + getArenaName(arenaTag)]

  if (different.has('battleModes')) labels.push(filters.battleModes.map(mode => battleModeSelection(mode).title).join(', ') || 'Все режимы')
  if (filters.tankTags.length) {
    if (different.has('tankTags')) labels.push(filters.tankTags.map(tag => getTankName(tag)).join(', '))
  } else {
    if (different.has('tankTypes')) labels.push(filters.tankTypes.join(', ') || 'Все типы')
    if (different.has('tankLevels')) labels.push(filters.tankLevels.map(level => romanNumberProcessor(level)).join(', ') || 'Все уровни')
    if (different.has('tankTags') && !filters.tankTypes.length && !filters.tankLevels.length) labels.push('Все танки')
  }
  return labels.join(' • ')
}

export function useMapComparison(filters: Ref<MapFilters>) {
  const { params } = useQueryStorage(mapComparisonParams, { history: 'replace', debounce: 150 })

  const annotations = computed({
    get: () => comparisonAnnotationState(params.annotations.value),
    set: value => { params.annotations.value = comparisonAnnotationKeys(value) },
  })

  const selection = computed(() => snapshotMapFilters(filters.value))
  const sources = computed<MapComparisonSource[]>(() => {
    const current = selection.value
    const resolved = params.compare.value.map(resolveMapSource)
    const available = resolved.filter(source => source.arenaTag !== null)
    const different = new Set((Object.keys(current) as (keyof MapFilters)[]).filter(key =>
      available.some(source => !sameSet<string | number>(current[key], source.filters[key]))))

    return resolved.map(source => {
      if (source.arenaTag !== null) return { ...source, name: comparisonName(source.arenaTag, source.filters, different) }
      const name = source.resolution === 'loading' ? 'Загрузка…' : 'Карта из ссылки'
      return { ...source, name }
    })
  })
  const comparedSources = computed(() => {
    const current = selection.value
    const keys = Object.keys(current) as (keyof MapFilters)[]
    return new Map(sources.value.flatMap(source => {
      if (source.arenaTag === null || !keys.every(key => sameSet<string | number>(source.filters[key], current[key]))) return []
      return [[source.arenaTag, source.tag] as const]
    }))
  })
  const comparedTags = computed(() => new Set(comparedSources.value.keys()))

  function addMany(tags: readonly string[]) {
    const occupied = new Set(params.compare.value.map(({ color }) => comparisonColor(color).replace(/^(#[\da-f]{6})ff$/, '$1')))
    const added = new Set(comparedTags.value)
    const additions: SavedMapSource[] = []
    let index = 0

    for (const arenaTag of tags) {
      if (added.has(arenaTag)) continue
      added.add(arenaTag)
      while (occupied.has(comparisonColor(index))) index++
      occupied.add(comparisonColor(index))
      additions.push({ arenaTag, filters: selection.value, color: index++, enabled: true })
    }
    if (additions.length) params.compare.value = [...params.compare.value, ...additions]
  }

  function remove(tag: string) {
    params.compare.value = params.compare.value.filter(source => mapSourceKey(source.arenaTag, source.filters) !== tag)
  }

  function toggle(arenaTag: string) {
    const tag = comparedSources.value.get(arenaTag)
    if (tag !== undefined) return remove(tag)
    addMany([arenaTag])
  }

  function changeColor(tag: string, color: string) {
    if (!/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(color)) return
    params.compare.value = params.compare.value.map(source => mapSourceKey(source.arenaTag, source.filters) === tag
      ? { ...source, color: color.toLowerCase() } : source)
  }

  function setDisabled(tags: ReadonlySet<string>) {
    params.compare.value = params.compare.value.map(source => ({ ...source, enabled: !tags.has(mapSourceKey(source.arenaTag, source.filters)) }))
  }

  return {
    sources, comparedTags, toggle, addMany, changeColor, setDisabled, remove, clear: () => { params.compare.value = [] },
    metric: params.metric, step: params.step, averageWindow: params.averageWindow, annotations,
  }
}
