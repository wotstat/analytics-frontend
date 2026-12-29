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

function slugPart(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function achievementTankIndex(tags: string[]) {
  const groups = Map.groupBy(tags, tag => slugPart(tag.replace(/^[^:]+:[a-z]+\d+_/i, '')))
  const byTag = new Map<string, string>()
  const bySlug = new Map<string, string>()

  for (const [name, group] of groups) {
    for (const tag of group) {
      const slug = group.length === 1 && name ? name : slugPart(tag)
      byTag.set(tag, slug)
      bySlug.set(slug, tag)
    }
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
