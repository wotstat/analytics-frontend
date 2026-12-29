import { computed, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import { loading, type Status } from '@/db'
import { usePageMeta } from '@/meta/pageMeta'
import { vehicleCatalog } from '@/shared/game/domain/vehicles/catalog'
import { createStatisticsMetaCatalog } from '../../shared/meta/utils/catalog'
import type { AchievementKind, AchievementTankIndex } from '../utils/achievementLinks'
import { achievementMetaTags } from '../meta/utils/tags'

export function useAchievementPageMeta(kind: AchievementKind, tanks: Ref<AchievementTankIndex>, status: () => Status) {
  const route = useRoute()
  const catalog = computed(() => createStatisticsMetaCatalog(vehicleCatalog.value.data, []))

  usePageMeta(() => {
    const { tank, compare } = route.query
    if (!tank && !compare) return {}
    if (vehicleCatalog.value.status === loading) return null
    if (tank && status() === loading) return null

    const url = new URL(route.fullPath, location.origin)
    return achievementMetaTags(kind, url, () => tanks.value, catalog.value)
  })
}
