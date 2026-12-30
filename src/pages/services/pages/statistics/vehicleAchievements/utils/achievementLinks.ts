export const achievementLatestTables = {
  marks: 'MoeInfoLatest',
  mastery: 'MasteryInfoLatest',
} as const
export type AchievementKind = keyof typeof achievementLatestTables

export type AchievementTankGroup = {
  kind: AchievementKind
  region: string
  tags: string[]
}

export const achievementTankGroupsQuery = Object.entries(achievementLatestTables).map(([kind, table]) => `
  select '${kind}' as kind, region, groupUniqArray(tag) as tags
  from WOT.${table} final
  where tag != ''
  group by region
`).join(' union all ')

export function achievementTankIndex(tags: string[]) {
  const byTag = new Map<string, string>()
  const bySlug = new Map<string, string>()

  for (const tag of tags) {
    const slug = tag.slice(tag.indexOf(':') + 1)
    byTag.set(tag, slug)
    bySlug.set(slug, tag)
  }

  return { byTag, bySlug }
}

export type AchievementTankIndex = ReturnType<typeof achievementTankIndex>

export function achievementQueryString(region: string, tank?: string) {
  const params = new URLSearchParams()
  if (tank) params.set('tank', tank)
  if (region !== 'RU') params.set('region', region)
  return params.size ? '?' + params : ''
}

export function achievementPath(kind: AchievementKind, region: string, tank?: string) {
  return `/services/${kind}${achievementQueryString(region, tank)}`
}
