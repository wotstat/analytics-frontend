import { defineMetaDefinition } from '@/meta/utils'
import { useI18n } from '@/shared/i18n/useI18n'
import i18n from '../mods/i18n.json'
import { installPresets, mainMods, modSlug, modTagFromSlug, modTags, positionsMod, supportsGame } from '../mods/mods'
import InstallMetaCard from './InstallMetaCard.vue'

const { t } = useI18n(i18n)
const installPath = /^\/install(?:\/([^/]+))?\/?$/i
const installUrl = 'https://wotstat.info/install'
const games = 'Мир танков · World of Tanks'
const list = new Intl.ListFormat('ru')
const modName = (tag: string) => t(`name:${tag}`)

function modDescription(tag: string) {
  const description = t(`description:${tag}`)
  return tag === positionsMod.tag ? `${description} Нужна лицензия.` : description
}

const mainTags = mainMods.map(mod => mod.tag)
const mainNames = mainTags.map(modName).join(', ')
const overviewSubtitle = 'Выберите моды и установите их прямо через браузер.'
const overview = {
  meta: {
    title: 'Установка модов для «Мира танков» и World of Tanks — WotStat',
    description: `${mainNames} и другие моды. ${overviewSubtitle}`,
    imageAlt: `Установщик WotStat — ${mainNames} и другие моды`,
  },
  props: {
    title: 'Установка модов',
    subtitle: overviewSubtitle,
    tags: [...mainTags, 'wotstat.lootbox-open-multiplier', 'izeberg.modssettingsapi', 'me.poliroid.modslistapi'],
    label: 'Веб-установщик',
    footer: games,
    kind: 'overview',
  },
}

function modPage(tag: string) {
  const title = modName(tag)
  const subtitle = modDescription(tag)
  const mtOnly = !supportsGame(tag, 'wot')
  const target = mtOnly ? '«Мира танков»' : '«Мира танков» и World of Tanks'

  return {
    meta: {
      title: `Мод «${title}» — WotStat`,
      description: `${subtitle} Скачайте мод для ${target}.`,
      imageAlt: `Мод «${title}» в установщике WotStat`,
    },
    props: {
      title,
      subtitle,
      tags: [tag],
      label: `Мод от ${t(`author:${tag}`)}`,
      footer: mtOnly ? 'Мир танков' : games,
      kind: 'mod',
    },
  }
}

function presetPage(key: string, tags: string[]) {
  const combined = key === 'widgets-analytics'
  const title = combined ? list.format(tags.map(modName)) : modName(tags[0])
  const subtitle = combined
    ? 'Добавьте виджеты в игру и собирайте статистику боёв и выстрелов в WotStat.'
    : modDescription(tags[0])
  const names = list.format(tags.map(tag => `«${modName(tag)}»`))
  const selected = tags.length === 1 ? 'выбранным модом' : 'выбранными модами'

  return {
    meta: {
      title: `${title} — установка через WotStat`,
      description: tags.length > 1 ? `${subtitle} В набор входят ${names}.` : subtitle,
      imageAlt: `Установщик WotStat с ${selected} ${names}`,
    },
    props: {
      title,
      subtitle,
      tags,
      label: tags.length === 1 ? 'Веб-установщик' : 'Выбрано для установки',
      footer: games,
      kind: 'preset',
    },
  }
}

const presets = new Map(Array.from(installPresets, ([key, tags]) => [key, presetPage(key, tags)]))

function modFromUrl(url: URL) {
  const slug = installPath.exec(url.pathname)?.[1]
  if (!slug) return
  try {
    return modTagFromSlug(decodeURIComponent(slug))
  } catch {
    return
  }
}

function installPage(url: URL) {
  const tag = modFromUrl(url)
  if (tag) return modPage(tag)

  const keys = url.searchParams.getAll('preset')
  if (keys.length !== 1) return overview
  return presets.get(keys[0]) ?? overview
}

export default defineMetaDefinition({
  id: 'install',
  component: InstallMetaCard,
  priority: 10,
  match: url => installPath.test(url.pathname),
  name: 'Моды/Установщик',
  summary: 'Установщик, готовые наборы и описания отдельных модов.',
  examples: [
    { name: overview.props.title, url: installUrl },
    ...Array.from(presets, ([key, page]) => ({
      name: `Пресет · ${page.props.title}`,
      url: `${installUrl}?preset=${key}`,
    })),
    ...modTags.map(tag => ({ name: `Мод · ${modName(tag)}`, url: `${installUrl}/${modSlug(tag)}` })),
  ],
  meta: url => installPage(url).meta,
  props: url => installPage(url).props,
})
