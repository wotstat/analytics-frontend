import { createClient } from '@clickhouse/client-web'
import type { SitemapContext, SitemapGenerator } from '../../../../../../vitePlugins/sitemap/types.ts'
import { regions } from '@/shared/game/domain/region/regions'
import {
  achievementQueryString, achievementTankGroupsQuery, achievementTankIndex,
  type AchievementKind, type AchievementTankGroup,
} from './utils/achievementLinks'

async function loadTankGroups(origin: string) {
  const client = createClient({
    url: origin,
    pathname: '/api/db/',
    username: 'public',
    request_timeout: 10_000,
  })

  const result = await client.query({ query: achievementTankGroupsQuery, format: 'JSONEachRow' })
  return result.json<AchievementTankGroup>()
}

const snapshots = new WeakMap<SitemapContext, ReturnType<typeof loadTankGroups>>()

function tankGroups(context: SitemapContext) {
  const cached = snapshots.get(context)
  if (cached) return cached

  const snapshot = loadTankGroups(context.origin)
  snapshots.set(context, snapshot)
  return snapshot
}

export const achievementPaths = (kind: AchievementKind): SitemapGenerator => async (context, path) => {
  const paths: string[] = []
  for (const { kind: groupKind, region, tags } of await tankGroups(context)) {
    if (groupKind !== kind || !regions.some(live => live === region)) continue

    const { bySlug } = achievementTankIndex(tags)
    if (bySlug.size !== tags.length) throw new Error(`Sitemap: duplicate tank URLs for ${kind} in ${region}`)

    for (const slug of bySlug.keys()) paths.push(path + achievementQueryString(region, slug))
  }

  if (!paths.length) throw new Error(`Sitemap: no tank URLs for ${kind}`)
  return paths.sort()
}
