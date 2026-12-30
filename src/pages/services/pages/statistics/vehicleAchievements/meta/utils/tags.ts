import type { MetaTags } from '@/meta/utils'
import { regionToGame } from '@/shared/game/domain/wot'
import type { StatisticsMetaCatalog } from '../../../shared/meta/utils/catalog'
import { summarize } from '../../../shared/meta/utils/text'
import { selectionLabels } from '../../../vehicles/meta/utils/selectionLabels'
import { vehicleLabel, vehicleMetaTitle } from '../../../vehicles/meta/utils/tags'
import { achievementLabel } from '../../utils/achievementSeries'
import { achievementPath } from '../../utils/achievementLinks'
import { achievementViewLabels, type AchievementKind } from '../../utils/achievements'
import type { AchievementTankLookup } from './catalog'
import { readAchievementCompareParams, readAchievementTableParams } from './params'

export const achievementCopy = {
  marks: {
    heading: 'Отметки на стволах',
    description: 'Планки суммарного урона для первой, второй, третьей отметок и 100%.',
  },
  mastery: {
    heading: 'Знаки классности',
    description: 'Планки чистого опыта для III, II, I степени и знака «Мастер».',
  },
}

function gameLabel(region: string) {
  const game = regionToGame(region) === 'mt' ? 'Мир танков' : 'World of Tanks'
  return region === 'RU' ? game : `${game} (${region})`
}

function tankTags(kind: AchievementKind, name: string | undefined, region: string) {
  if (!name || name === '?empty?') return

  const edition = gameLabel(region)
  const regionText = region === 'RU' ? '' : ` в регионе ${region}`

  if (kind === 'mastery') return {
    title: `Планка мастера на ${name} — ${edition} | WotStat`,
    description: `Сколько чистого опыта нужно для получения Мастера на ${name}${regionText}? Актуальные планки знаков классности и история их изменения.`,
  }

  return {
    title: `Отметки на ${name} — ${edition} | WotStat`,
    description: `Сколько суммарного урона нужно для получения отметок на ${name}${regionText}? Актуальные планки первой, второй и третьей отметок и история их изменения.`,
  }
}

function compareTags(kind: AchievementKind, url: URL, catalog?: StatisticsMetaCatalog) {
  const { heading } = achievementCopy[kind]
  const { sources, region, metrics } = readAchievementCompareParams(kind, url)

  const names = sources.flatMap(({ target, filters }) => {
    if (!('tank' in target)) return []
    const name = vehicleLabel(target.tank, filters, catalog)
    return name ? [name] : []
  })

  let details = 'Сравнение'
  if (names.length && names.length === sources.length) details = summarize([...new Set(names)])

  const labels = metrics.map(achievementLabel).join(', ')
  const metricSuffix = labels ? `: ${labels}` : ''

  return {
    title: vehicleMetaTitle(heading, details, region),
    description: `Динамика планок по выбранным танкам${metricSuffix}.`,
    imageAlt: `График: ${[heading, details, region].join(' · ')}`,
  }
}

export function achievementMetaTags(
  kind: AchievementKind,
  url: URL,
  tanks?: AchievementTankLookup,
  catalog?: StatisticsMetaCatalog,
): MetaTags {
  const { region, tank, tankTag, filters, view } = readAchievementTableParams(kind, url, tanks)
  const name = tankTag && catalog?.vehicleNames.get(tankTag)?.trim()

  const path = achievementPath(kind, region, tankTag ? tank : undefined)
  const canonical = new URL(path, 'https://wotstat.info').href
  const personal = tankTags(kind, name, region)

  if (url.searchParams.get('compare')?.trim())
    return { ...compareTags(kind, url, catalog), ...personal, canonical }

  const details = selectionLabels(filters)
  if (filters.search) details.push(`Поиск: «${filters.search.slice(0, 60)}»`)

  const { heading, description } = achievementCopy[kind]
  const subject = [heading, region, ...details].filter(Boolean).join(' · ')
  const edition = gameLabel(region)

  return {
    title: `${vehicleMetaTitle(heading, details.join(' · '), edition)} | WotStat`,
    description: `${description} Актуальные данные и история изменений для игры ${edition}.`,
    ...personal,
    canonical,
    imageAlt: tankTag
      ? `График: ${[heading, name, region].filter(Boolean).join(' · ')}`
      : `${achievementViewLabels[view]} планок: ${subject}`,
  }
}
