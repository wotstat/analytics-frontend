import { comp7SeasonSchedule, getSeasonDuration } from '@/shared/game/domain/comp7/utils'

const DAY_MS = 24 * 60 * 60 * 1000

export type OnslaughtSeason = {
  region: string
  season: string
  start: string
  startsAt?: number
}

export function mergeOnslaughtSeasons(observed: readonly OnslaughtSeason[]) {
  const seasons = new Map(observed.map(item => [`${item.region}:${item.season}`, item]))

  for (const { region, season, start } of comp7SeasonSchedule) {
    seasons.set(`${region}:${season}`, { region, season, start: start.slice(0, 10), startsAt: Date.parse(start) })
  }

  return [...seasons.values()].sort((a, b) => b.start.localeCompare(a.start) || b.season.localeCompare(a.season))
}

export function resolveOnslaughtSeason(seasons: readonly OnslaughtSeason[], region: string, requested: string | null) {
  const regional = seasons.filter(item => item.region === region)
  const now = Date.now()
  return regional.find(item => item.season === requested)
    ?? regional.find(item => hasOnslaughtSeasonStarted(item, now))
}

export function hasOnslaughtSeasonStarted(season: OnslaughtSeason, now: number) {
  return season.startsAt === undefined || season.startsAt <= now
}

export function getOnslaughtSeasonInterval(season: OnslaughtSeason | undefined) {
  if (!season) return null
  const start = new Date(season.start)
  if (isNaN(start.getTime())) return null
  const duration = getSeasonDuration(season.season, season.region)
  return { start, end: new Date(start.getTime() + duration), length: duration / DAY_MS }
}
