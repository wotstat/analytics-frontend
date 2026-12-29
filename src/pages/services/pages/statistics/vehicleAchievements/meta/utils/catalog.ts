import type { MetaContextDefinition } from '@/meta/context/utils/types'
import {
  achievementTankGroupsQuery, achievementTankIndex,
  type AchievementKind, type AchievementTankGroup, type AchievementTankIndex,
} from '../../utils/achievementLinks'

export type AchievementTankLookup = (kind: AchievementKind, region: string) => AchievementTankIndex | undefined

export const achievementTankCatalog = {
  id: 'achievement-tanks',
  initialWaitMs: 3_000,
  refreshIntervalMs: 60 * 60 * 1000,
  load: async ({ query, signal }): Promise<AchievementTankLookup> => {
    const { data } = await query<AchievementTankGroup>(achievementTankGroupsQuery, {
      abortSignal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
      cache: { ttl: 3600 },
      proxyCache: true,
      settings: { use_query_cache: 0 },
    })

    const groups = new Map(data.map(({ kind, region, tags }) => [`${kind}/${region}`, achievementTankIndex(tags)]))
    return (kind, region) => groups.get(`${kind}/${region}`)
  },
} satisfies MetaContextDefinition
