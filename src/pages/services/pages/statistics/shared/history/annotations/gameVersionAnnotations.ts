import { computed, shallowRef, toValue, watch, type ComputedRef, type MaybeRefOrGetter } from 'vue'
import { LONG_CACHE, query } from '@/db'
import { regions as allRegions, type QueryRegion } from '@/shared/game/domain/region/regions'
import { DAY } from '@/shared/ui/chart/timeSeries/utils/timeSeriesTime'
import { historyDayStart } from '../period/historyStep'
import type { VersionAnnotationVisibility } from './settings/useHistoryAnnotationSettings'
import type { VersionHistoryAnnotation } from './utils/historyAnnotations'

type GameVersionRow = {
  region: QueryRegion
  gameVersionFull: string
  timestamp: number
}

const versionsQuery = `
  select region, gameVersionFull, toUnixTimestamp(min(datetime)) as timestamp
  from GameVersions
  where region in ('RU', 'EU', 'NA', 'ASIA', 'CN')
  group by region, gameVersionFull
  order by region, timestamp, gameVersionFull
  limit 1000
`

export function useGameVersionAnnotations(
  visibility: ComputedRef<VersionAnnotationVisibility>, regions: ComputedRef<readonly QueryRegion[]>,
  { includeTooltipVersion = false }: { includeTooltipVersion?: MaybeRefOrGetter<boolean> } = {}) {
  const versions = shallowRef<readonly GameVersionRow[]>([])
  watch(() => toValue(includeTooltipVersion) || Object.values(visibility.value).some(Boolean), async (enabled, _, onCleanup) => {
    if (!enabled) return

    let active = true
    onCleanup(() => { active = false })
    try {
      // Запрос справочника общий, поэтому закрытие одного графика не отменяет его для остальных.
      const { data } = await query<GameVersionRow>(versionsQuery, { cache: LONG_CACHE })
      if (active) versions.value = data
    } catch (reason) {
      if (active) console.error(reason)
    }
  }, { immediate: true })
  const selectedRegions = computed(() => regions.value.length ? regions.value : allRegions)

  const annotations = computed<VersionHistoryAnnotation[]>(() => {
    const selected = new Set(selectedRegions.value)
    const seenVersions = new Set<string>()
    const seenPatches = new Set<string>()
    const show = visibility.value
    const multipleRegions = selected.size > 1
    const annotations: VersionHistoryAnnotation[] = []

    for (const row of versions.value) {
      if (!selected.has(row.region)) continue

      const match = row.gameVersionFull.match(/^v\.(\d+)\.(\d+)\.(\d+)\.(\d+)\s+#(\d+)$/)
      if (!match) continue

      const version = `${match[1]}.${match[2]}`
      const patch = `${version}.${match[3]}`
      const versionKey = `${row.region}:${version}`
      const patchKey = `${row.region}:${patch}`

      const firstVersion = !seenVersions.has(versionKey)
      const firstPatch = !seenPatches.has(patchKey)
      seenVersions.add(versionKey)
      seenPatches.add(patchKey)

      const annotation = (() => {
        if (show.versions && firstVersion) return { kind: 'version', name: version } as const
        if (show.patches && firstPatch) return { kind: 'patch', name: patch } as const
        if (show.micropatches && match[5] !== '0000') {
          return { kind: 'micropatch', name: `${patch}.${match[4]} #${match[5]}` } as const
        }
      })()
      if (!annotation) continue

      const { kind, name } = annotation
      const label = multipleRegions ? `[${row.region}] ${name}` : name
      annotations.push({
        timestamp: kind === 'micropatch' ? row.timestamp : Math.floor(row.timestamp / DAY) * DAY,
        label,
        kind,
      })
    }

    return annotations.sort((a, b) => a.timestamp - b.timestamp)
  })

  function versionForPeriod(periodEnd: string): string | null {
    const endExclusive = historyDayStart(periodEnd) + DAY
    const selected = new Set(selectedRegions.value)
    const latest = new Map<QueryRegion, GameVersionRow>()

    for (const row of versions.value) {
      if (!selected.has(row.region) || row.timestamp >= endExclusive) continue
      const previous = latest.get(row.region)
      if (!previous || row.timestamp >= previous.timestamp) latest.set(row.region, row)
    }

    const labels = selectedRegions.value.flatMap(region => {
      const row = latest.get(region)
      if (!row) return []
      const version = row.gameVersionFull.replace(/^v\./, '')
      let label = version
      if (version.endsWith('#0000')) label = version.replace(/\.\d+\s+#0000$/, '')
      else if (!visibility.value.micropatches) label = version.replace(/\s+#\d+$/, '')
      return [selected.size > 1 ? `[${region}] ${label}` : label]
    })

    return labels.length ? labels.join(' · ') : null
  }

  return { annotations, versionForPeriod }
}
