import { defineMetaDefinition, everyDays } from '@/meta/utils'
import type { ContextValues } from '@/meta/context/utils/types'
import { statisticsMetaCatalog } from '../../shared/meta/utils/catalog'
import { slotSerializer } from '../../vehicles/metrics/utils/slotSerializer'
import { achievements, type AchievementKind } from '../utils/achievements'
import AchievementMetaCard from './AchievementMetaCard.vue'
import AchievementCompareMetaCard from './compare/AchievementCompareMetaCard.vue'
import { achievementTankCatalog } from './utils/catalog'
import { readAchievementTableParams } from './utils/params'
import { achievementCopy, achievementMetaTags } from './utils/tags'

const contexts = { statisticsMetaCatalog, achievementTankCatalog }
const meta = (kind: AchievementKind) => (url: URL, context: ContextValues<typeof contexts>) =>
  achievementMetaTags(kind, url, context.achievementTankCatalog, context.statisticsMetaCatalog)

const cache = { htmlSeconds: 10, imageSeconds: 3600 }
const revisionKey = () => everyDays(1)

function matches(url: URL, kind: AchievementKind) {
  const path = url.pathname.replace(/\/$/, '')
  return path === `/services/${kind}` || path === `/session/${kind}`
}

function overviewDefinition(kind: AchievementKind) {
  const { heading, description } = achievementCopy[kind]
  return {
    id: `vehicle-${kind}`,
    name: `Техника/${heading}`,
    priority: 10,
    component: AchievementMetaCard,
    props: (url: URL, context: ContextValues<typeof contexts>) => {
      const { tankTag } = readAchievementTableParams(kind, url, context.achievementTankCatalog)
      return { kind, heading, tankTag: tankTag ?? null }
    },
    match: (url: URL) => matches(url, kind),
    summary: description,
    contexts,
    meta: meta(kind),
    cache,
    revisionKey,
    examples: [
      { name: 'Интервалы · RU', url: `https://wotstat.info/services/${kind}` },
      { name: 'ИС-7 · RU', url: `https://wotstat.info/services/${kind}?tank=R45_IS-7` },
      { name: 'Таблица · RU', url: `https://wotstat.info/services/${kind}?view=table` },
      { name: 'EU · тяжёлые танки X уровня', url: `https://wotstat.info/session/${kind}?region=EU&level=10&type=HT` },
      { name: 'По приросту за неделю', url: `https://wotstat.info/services/${kind}?delta=week&delta-sort=1` },
    ],
  }
}

function compareDefinition(kind: AchievementKind) {
  const { heading } = achievementCopy[kind]
  const base = `https://wotstat.info/services/${kind}`
  const metrics = achievements[kind].slots.map(slotSerializer.serialize).join(',')

  return {
    id: `vehicle-${kind}-compare`,
    name: `Техника/${heading} · сравнение`,
    priority: 100,
    component: AchievementCompareMetaCard,
    props: { kind, heading },
    match: (url: URL) => matches(url, kind) && Boolean(url.searchParams.get('compare')?.trim()),
    contexts,
    meta: meta(kind),
    cache,
    revisionKey,
    summary: 'Динамика выбранных планок по танкам и регионам.',
    examples: [
      { name: 'ИС-7 · все планки', url: `${base}?compare=HpeZ&metric=${metrics}` },
      { name: 'Два танка · одна планка', url: `${base}?compare=4u2COGR` },
      { name: 'Три танка', url: `${base}?compare=1LNldlOSbb` },
      { name: 'Четыре танка', url: `${base}?compare=MvatySHYU7XP` },
      { name: 'Шесть танков', url: `${base}?compare=1jUeJcLff4JkMnoxE8` },
      { name: 'Двенадцать танков', url: `${base}?compare=11KSRwniuzEfXKZHn9xyWB6TGJCfBBmDYv8gNZkpidMMl` },
      { name: 'ИС-7 · RU и EU · по неделям', url: `${base}?compare=I6lztDPPLRlKi2EFqmqVPtLaZL4ZGpVq7IO&step=week` },
    ],
  }
}

export const marksMeta = defineMetaDefinition(overviewDefinition('marks'))
export const masteryMeta = defineMetaDefinition(overviewDefinition('mastery'))
export const marksCompareMeta = defineMetaDefinition(compareDefinition('marks'))
export const masteryCompareMeta = defineMetaDefinition(compareDefinition('mastery'))
