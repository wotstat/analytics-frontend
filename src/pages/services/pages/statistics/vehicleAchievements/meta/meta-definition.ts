import { defineMetaDefinition, everyDays } from '@/meta/utils'
import { statisticsMetaCatalog, type StatisticsMetaCatalog } from '../../shared/meta/utils/catalog'
import { selectionLabels } from '../../vehicles/meta/utils/selectionLabels'
import { summarize } from '../../shared/meta/utils/text'
import { vehicleLabel, vehicleMetaTitle } from '../../vehicles/meta/utils/tags'
import { achievementLabel } from '../utils/achievementSeries'
import { achievementViewLabels, type AchievementKind } from '../utils/achievements'
import AchievementTableMetaCard from './AchievementTableMetaCard.vue'
import AchievementCompareMetaCard from './compare/AchievementCompareMetaCard.vue'
import { readAchievementCompareParams, readAchievementTableParams } from './utils/params'

const copy = {
  marks: {
    heading: 'Отметки на стволах',
    description: 'Планки суммарного урона для первой, второй, третьей отметок и 100%.',
  },
  mastery: {
    heading: 'Знаки классности',
    description: 'Планки чистого опыта для III, II, I степени и знака «Мастер».',
  },
}

const cache = { htmlSeconds: 10, imageSeconds: 3600 }
const revisionKey = () => everyDays(1)

function matches(url: URL, kind: AchievementKind) {
  const path = url.pathname.replace(/\/$/, '')
  return path === `/services/${kind}` || path === `/session/${kind}`
}

function tableDefinition(kind: AchievementKind) {
  const { heading, description } = copy[kind]
  return {
    id: `vehicle-${kind}`,
    name: `Техника/${heading}`,
    priority: 10,
    component: AchievementTableMetaCard,
    props: { kind, heading },
    match: (url: URL) => matches(url, kind),
    summary: description,
    cache,
    revisionKey,
    examples: [
      { name: 'Интервалы · RU', url: `https://wotstat.info/services/${kind}` },
      { name: 'Таблица · RU', url: `https://wotstat.info/services/${kind}?view=table` },
      { name: 'EU · тяжёлые танки X уровня', url: `https://wotstat.info/session/${kind}?region=EU&level=10&type=HT` },
      { name: 'По приросту за неделю', url: `https://wotstat.info/services/${kind}?delta=week&delta-sort=1` },
    ],
    meta: (url: URL) => {
      const { region, filters, view } = readAchievementTableParams(kind, url)
      const details = selectionLabels(filters)
      if (filters.search) details.push(`Поиск: «${filters.search.slice(0, 60)}»`)

      const subject = [heading, region, ...details].join(' · ')
      return {
        title: vehicleMetaTitle(heading, region, details.join(' · ')),
        description,
        imageAlt: `${achievementViewLabels[view]} планок: ${subject}`,
      }
    },
  }
}

function compareDefinition(kind: AchievementKind) {
  const { heading } = copy[kind]
  const base = `https://wotstat.info/services/${kind}`
  const metric = kind === 'marks' ? 'marks-p95' : 'mastery-p99'

  return {
    id: `vehicle-${kind}-compare`,
    name: `Техника/${heading} · сравнение`,
    priority: 100,
    component: AchievementCompareMetaCard,
    props: { kind, heading },
    match: (url: URL) => matches(url, kind) && Boolean(url.searchParams.get('compare')?.trim()),
    contexts: { statisticsMetaCatalog },
    cache,
    revisionKey,
    summary: 'Динамика выбранных планок по танкам и регионам.',
    examples: [
      { name: 'ИС-7 · все планки', url: `${base}?compare=HpeZ` },
      { name: 'Два танка · одна планка', url: `${base}?compare=4u2COGR&metric=${metric}` },
      { name: 'Три танка', url: `${base}?compare=1LNldlOSbb` },
      { name: 'Четыре танка', url: `${base}?compare=MvatySHYU7XP` },
      { name: 'Шесть танков', url: `${base}?compare=1jUeJcLff4JkMnoxE8` },
      { name: 'Двенадцать танков', url: `${base}?compare=11KSRwniuzEfXKZHn9xyWB6TGJCfBBmDYv8gNZkpidMMl` },
      { name: 'ИС-7 · RU и EU · по неделям', url: `${base}?compare=I6lztDPPLRlKi2EFqmqVPtLaZL4ZGpVq7IO&step=week` },
    ],
    meta: (url: URL, { statisticsMetaCatalog: catalog }: { statisticsMetaCatalog?: StatisticsMetaCatalog }) => {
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
    },
  }
}

export const marksMeta = defineMetaDefinition(tableDefinition('marks'))
export const masteryMeta = defineMetaDefinition(tableDefinition('mastery'))
export const marksCompareMeta = defineMetaDefinition(compareDefinition('marks'))
export const masteryCompareMeta = defineMetaDefinition(compareDefinition('mastery'))
