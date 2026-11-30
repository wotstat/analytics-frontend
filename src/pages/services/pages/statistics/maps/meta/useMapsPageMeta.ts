import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { loading } from '@/db'
import { usePageMeta } from '@/meta/pageMeta'
import { arenaCatalog } from '@/shared/game/domain/arenas/catalog'
import { vehicleCatalog } from '@/shared/game/domain/vehicles/catalog'
import { createStatisticsMetaCatalog } from '../../shared/meta/utils/catalog'
import { hasMapComparison, readMapMetaParams } from './utils/params'
import { mapsCompareMetaTags, mapsTableMetaTags } from './utils/tags'

export function useMapsPageMeta() {
  const route = useRoute()
  const catalog = computed(() => createStatisticsMetaCatalog(vehicleCatalog.value.data, arenaCatalog.value.data))

  usePageMeta(() => {
    const url = new URL(route.fullPath, location.origin)
    const params = readMapMetaParams(url)
    const comparing = hasMapComparison(url)
    const sources = params.sources.filter(source => source.enabled)
    const filters = comparing ? sources.map(source => source.filters) : [params.filters]
    if (sources.length && arenaCatalog.value.status === loading) return null
    if (filters.some(filter => filter.tankTags.length) && vehicleCatalog.value.status === loading) return null

    if (comparing) return mapsCompareMetaTags(url, catalog.value)
    return mapsTableMetaTags(url, catalog.value)
  })
}
