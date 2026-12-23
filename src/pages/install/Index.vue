<template>
  <div class="page">
    <h1>Установка модов</h1>
    <p>Вы можете установить моды прямо через браузерный веб-установщик или скачать файлами и установить вручную.</p>

    <div class="space"></div>

    <div class="select-folder card" v-if="isBrowserSupported && !gameInfo">
      <div class="flex">
        <div class="flex-1">
          <h3>Предоставьте доступ к папке с игрой</h3>
          <p>Необходимо выбрать папку в которую установленна игра</p>
        </div>

        <div class="select">
          <button @click="selectFolder" class="primary">Выбрать</button>
        </div>
      </div>
    </div>

    <div class="select-folder-unsupported card" v-if="!isBrowserSupported">
      <h3>Ваш браузер не поддерживает веб-установку</h3>
      <p>Попробуйте Chrome 86+, Edge 86+, Opera 72+. Firefox и Safari пока не поддерживаются</p>
      <p>Вы всё ещё можете скачать моды архивом и установить их вручную</p>
    </div>

    <div class="game-info card" v-if="gameInfo">
      <div class="flex">
        <div class="logo-container">
          <MTLogo class="logo mt" v-if="gameInfo.realm == 'RU' || gameInfo.realm == 'RPT'" />
          <WOTLogo class="logo wot" v-else />
        </div>
        <div class="info">
          <MTName class="logo-name mt" v-if="gameInfo.realm == 'RU' || gameInfo.realm == 'RPT'" />
          <WOTName class="logo-name wot" v-else />
          <div class="version">
            <span>{{ gameInfo.version }}</span>
            <div class="badge" v-if="latestGameVersion && gameInfo.version !== (gameVendor(gameInfo.realm) == 'mt' ? latestGameVersion.lesta.version :
              latestGameVersion.wargaming.version)">
              <ArrowRight /> {{ gameVendor(gameInfo.realm) == 'mt' ? latestGameVersion.lesta.version :
                latestGameVersion.wargaming.version }}
            </div>
            <template v-if="gameInfo.modsSet.size">
              <span class="bullet">•</span>
              <span>Установлено модов: {{ gameInfo.modsSet.size }}</span>
            </template>
          </div>
        </div>
      </div>

      <button class="close" @click="close">
        <XIcon />
      </button>
    </div>

    <template v-if="!gameInfo">
      <div class="space"></div>
      <h4 class="flex-1">Предпочитаемая игра</h4>
      <div class="preferred-game">
        <div class="switcher">
          <button class="mt" :class="{ active: preferredGameVendor === 'mt' }" @click="preferredGameVendor = 'mt'">
            <MTName class="logo-name" />
            <MTLogo class="logo" />
          </button>
          <button class="divider" :class="{ active: preferredGameVendor === 'unknown' }"
            @click="preferredGameVendor = 'unknown'">/</button>
          <button class="wot" :class="{ active: preferredGameVendor === 'wot' }" @click="preferredGameVendor = 'wot'">
            <WOTLogo class="logo" />
            <WOTName class="logo-name" />
          </button>
        </div>

        <div class="version-info" v-if="latestGameVersion && preferredGameVendor !== 'unknown'">
          {{ preferredGameVendor == 'mt' ? latestGameVersion.lesta.version : latestGameVersion.wargaming.version }}
        </div>
      </div>
    </template>

    <!-- <div class="wot-warning" :style="{
      background: 'rgb(255 80 12 / 24%)',
      marginTop: '12px',
      borderRadius: '8px',
      padding: '8px',
      fontWeight: 'bold',
      color: 'white'
    }" v-if="preferredGameVendor === 'wargaming'">
      Поддержка WOT 2.0 появится в ближайшие несколько дней.
    </div> -->


    <div class="space"></div>

    <div class="line flex">
      <h4>Основные моды</h4>
    </div>

    <div class="main-mods">
      <ModCard :image="[WidgetsMainScreen, WidgetsBackScreen]"
        :model-value="enabledMods.get('wotstat.widgets') ?? false"
        :latest-version="version('wotstat.widgets') ?? undefined"
        :installed-version="installedVersion(widgetsMod.tag)"
        :prevent-effects="anyPopupShown"
        @update:model-value="v => enabledMods.set('wotstat.widgets', v)"
        @details="openModDetails(widgetsMod.tag)"
        ref="widgetsModCard">
        <template #info>
          <div class="header">
            <h5>
              <button type="button" @click.stop="openModDetails(widgetsMod.tag)">
                {{ t('name:wotstat.widgets') }}
              </button>
            </h5>
            <a :href="widgetsMod.source.url" target="_blank" class="circle" @click.stop>
              <Github class="github" />
            </a>
          </div>
          <p>Модификация позволяет добавлять веб-виджеты прямо в игру.</p>
          <div class="badges">
            <div class="badge blue" v-if="version('wotstat.widgets')"> v{{ version('wotstat.widgets') }}</div>
            <Download class="download" @click.stop="e => onClickDownload(e, 'wotstat.widgets')" />
          </div>
        </template>
      </ModCard>

      <ModCard :image="[AnalyticsMain, AnalyticsBack1, AnalyticsBack2]"
        :model-value="enabledMods.get('wotstat.analytics') ?? false"
        :latest-version="version('wotstat.analytics') ?? undefined"
        :installed-version="installedVersion(analyticsMod.tag)"
        :prevent-effects="anyPopupShown"
        @update:model-value="v => enabledMods.set('wotstat.analytics', v)"
        @details="openModDetails(analyticsMod.tag)"
        ref="analyticsModCard">
        <template #info>
          <div class="header">
            <h5>
              <button type="button" @click.stop="openModDetails(analyticsMod.tag)">
                {{ t('name:wotstat.analytics') }}
              </button>
            </h5>
            <a :href="analyticsMod.source.url" target="_blank" class="circle" @click.stop>
              <Github class="github" />
            </a>
          </div>
          <p>Собирает аналитические данные и отправляет их в базу данных WotStat.</p>
          <div class="badges">
            <div class="badge blue" v-if="version('wotstat.analytics')">v{{ version('wotstat.analytics') }}</div>
            <Download class="download" @click.stop="e => onClickDownload(e, 'wotstat.analytics')" />
          </div>
        </template>
      </ModCard>

      <ModCard :image="[EyeMarkerMain, EyeMarkerBack]"
        :model-value="enabledMods.get('wotstat.positions') ?? false"
        :latest-version="version('wotstat.positions') ?? undefined"
        :installed-version="installedVersion(positionsMod.tag)"
        :prevent-effects="anyPopupShown"
        @update:model-value="v => enabledMods.set('wotstat.positions', v)"
        @details="openModDetails(positionsMod.tag)"
        ref="positionsModCard">
        <template #info>
          <div class="header">
            <h5>
              <a :href="POSITIONS_URL" target="_blank" rel="noopener noreferrer" @click.stop>
                {{ t('name:wotstat.positions') }}
                <OpenExternal class="open-external" />
              </a>
            </h5>
            <a :href="positionsMod.source.url" target="_blank" class="circle" @click.stop>
              <Github class="github" />
            </a>
          </div>
          <p>Отображает эффективные позиции для каждого танка на каждой карте.</p>
          <div class="badges">
            <div class="badge blue" v-if="version('wotstat.positions')">v{{ version('wotstat.positions') }}</div>
            <div class="badge yellow">Необходима лицензия</div>
            <Download class="download" @click.stop="e => onClickDownload(e, 'wotstat.positions')" />
          </div>
        </template>
      </ModCard>
    </div>

    <div class="large-space"></div>

    <div class="other-mods" v-if="displayedModGroups.length">
      <div class="line flex">
        <h4 class="flex-1">Другие моды</h4>
        <div class="switcher">
          <button
            class="detail header-button"
            :class="{ active: displayType === 'detail' }"
            @click="displayType = 'detail'">
            <SidebarIcon />
          </button>
          <button
            class="table header-button"
            :class="{ active: displayType === 'table' }"
            @click="displayType = 'table'">
            <ListIcon />
          </button>
        </div>
      </div>

      <template v-if="displayType === 'table'">
        <table v-for="group in displayedModGroups" :key="group.title">
          <colgroup>
            <col class="selection">
            <col>
            <col v-if="group.showAuthor" class="author">
            <col class="version">
            <col class="source">
            <col class="action">
          </colgroup>
          <thead>
            <tr>
              <th class="group-title" colspan="2">{{ group.title }}</th>
              <th v-if="group.showAuthor" class="author">Автор</th>
              <th class="version">Версия</th>
              <th>Источник</th>
              <th></th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="mod in group.mods"
              :key="mod.tag"
              :class="`mod-${mod.tag.replace('.', '-')}`"
              @click="toggleMod(mod.tag)">
              <td>
                <Checkbox
                  v-bind="modCheckboxColors"
                  :class="{ 'is-dependency': dependencies.has(mod.tag) }"
                  :model-value="enabledMods.get(mod.tag) || dependencies.has(mod.tag)"
                  @update:model-value="toggleMod(mod.tag)"
                  @click.stop />
              </td>
              <td>
                <p class="name">
                  <button v-if="getModDetails(mod.tag)" type="button" @click.stop="openModDetails(mod.tag)">
                    {{ t(`name:${mod.tag}`) }}
                  </button>
                  <template v-else>{{ t(`name:${mod.tag}`) }}</template>
                  <span v-if="preferredGameVendor != 'unknown' && canUpdate(mod.tag)" class="badge update">
                    Обновление
                    <span class="versions">
                      {{ checkedMods.get(mod.tag) }}
                      <ArrowRight class="arrow-right" />
                      {{ mod.version }}
                    </span>
                  </span>
                  <span v-else-if="checkedMods.get(mod.tag)" class="badge installed">Установлен</span>
                  <span class="badge" v-if="mod.support && (preferredGameVendor == 'unknown' ||
                    preferredGameVendor == 'wot' && mod.support == 'mt-only' ||
                    preferredGameVendor == 'mt' && mod.support == 'wot-only')">
                    {{ mod.support == 'mt-only' ? 'Только Lesta' : 'Только WG' }}
                  </span>
                </p>
                <p class="description">
                  {{ t(`description:${mod.tag}`) }}
                  <button v-if="getModDetails(mod.tag)"
                    type="button"
                    class="details-link"
                    @click.stop="openModDetails(mod.tag)">Подробнее…</button>
                </p>
              </td>
              <td v-if="group.showAuthor" class="author">{{ t(`author:${mod.tag}`) }}</td>
              <td class="version">{{ mod.version }}</td>
              <td>
                <a :href="mod.source.url" target="_blank" rel="noopener noreferrer" @click.stop>{{ mod.source.name
                  }}</a>
              </td>
              <td>
                <Download class="download" @click.stop="e => onClickDownload(e, mod.tag)" />
              </td>
            </tr>
          </tbody>
        </table>
      </template>

      <div v-else class="detailed">
        <div class="info">
          <div class="list">
            <div class="group" v-for="group in displayedModGroups" :key="group.title">
              <h5 class="group-heading">{{ group.title }}</h5>
              <template v-for="mod in group.mods" :key="mod.tag">
                <div
                  class="element"
                  :class="{ selected: selectedModInDetail?.tag === mod.tag, [`mod-${mod.tag.replace('.', '-')}`]: true }"
                  @click="selectedModTag = mod.tag">
                  <Checkbox
                    v-bind="modCheckboxColors"
                    :class="{ 'is-dependency': dependencies.has(mod.tag) }"
                    :model-value="enabledMods.get(mod.tag) || dependencies.has(mod.tag)"
                    @update:model-value="toggleMod(mod.tag)"
                    @click.stop />
                  {{ t(`name:${mod.tag}`) }}
                  <div v-if="preferredGameVendor != 'unknown' && canUpdate(mod.tag)"
                    class="badge can-update"
                    v-tooltip:modStatus.top-float="`Доступно обновление ${checkedMods.get(mod.tag)} → ${mod.version}`">
                    <ArrowRight />
                  </div>
                  <div v-else-if="checkedMods.get(mod.tag)"
                    class="badge installed"
                    v-tooltip:modStatus.top-float="`Установлена версия ${checkedMods.get(mod.tag)}`">
                    <CheckmarkCircle />
                  </div>
                </div>
                <div class="separator"></div>
              </template>
            </div>
          </div>
        </div>
        <div class="detail">
          <h1 v-if="detailDescription?.title">{{ detailDescription.title }}</h1>
          <div class="markdown nice-scrollbar" :key="selectedModInDetail?.tag">
            <component :is="detailDescription.component" v-if="detailDescription" />
            <div v-else>
              {{ selectedModInDetail }}
            </div>
          </div>
          <ModDetailsFooter
            v-if="selectedModInDetail"
            :mod="selectedModInDetail"
            :installed-version="checkedMods.get(selectedModInDetail.tag)"
            :can-update="canUpdate(selectedModInDetail.tag)"
            @download="onClickDownload" />
        </div>
      </div>
    </div>

    <div class="large-space"></div>

    <div class="install-footer">
      <div class="info">
        <h4>Информация о модах</h4>
        <p v-if="latestMods.isFetching.value">Загрузка...</p>
        <p v-else-if="!latestMods.error.value">
          <span v-if="targetInstallMods.length > 0">
            Выбрано модов <span class="badge"> {{ targetInstallMods.length }}</span>.
          </span>
          <span v-else>Не выбрано ни одного мода.</span>

          <span v-if="gameInfo == null && isBrowserSupported">
            Для установки необходимо <a @click="selectFolder">выбрать</a> папку с игрой.
          </span>
        </p>
        <p v-else>
          Ошибка при загрузке списка модов. Попробуйте обновить страницу или попробовать позже.
        </p>
      </div>
      <div class="buttons">
        <button @click="downloadArchive" class="secondary"
          :disabled="targetInstallMods.length === 0 || latestMods.isFetching.value">Скачать
          архив</button>
        <button @click="install" class="primary"
          :disabled="gameInfo == null || targetInstallMods.length === 0 || latestMods.isFetching.value">Установить</button>
      </div>
    </div>

    <ModalWindow
      :display="modDetailsOpen"
      :title="popupTitle"
      title-size="large"
      class="mod-details-popup"
      @close="closeModDetails">
      <div class="markdown" v-if="popupDescription">
        <component :is="popupDescription.component" />
      </div>
      <template v-if="popupMod" #footer-content>
        <ModDetailsFooter
          :mod="popupMod"
          :installed-version="installedVersion(popupMod.tag)"
          :can-update="canUpdate(popupMod.tag)"
          @download="onClickDownload" />
      </template>
    </ModalWindow>

    <ExportArchive v-if="archiveDownload"
      :mods="archiveDownload.mods"
      :vendor="archiveDownload.vendor"
      @close="archiveDownload = null" />

    <InstallMods v-if="installPopupShown"
      :mods="targetInstallMods"
      :mods-path="gameInfo?.modsPath"
      :install-mod="installMod"
      :vendor="preferredGameVendor == 'unknown' ? 'mt' : preferredGameVendor"
      @close="installPopupShown = false" />

    <SelectFolderError v-if="selectFolderErrorRootHandle" :handle="selectFolderErrorRootHandle"
      @close="selectFolderErrorRootHandle = null" />
  </div>
</template>


<script setup lang="ts">
import { dotSeparatedCompare, gameVendor, useInstaller } from './utils/installer'
import MTLogo from './assets/mt-logo.svg'
import WOTLogo from './assets/wot-logo.svg'
import MTName from './assets/mt-name.svg'
import WOTName from './assets/wot-name.svg'
import ListIcon from './assets/list.svg'
import SidebarIcon from './assets/sidebar.svg'
import Github from './assets/github.svg'
import OpenExternal from './assets/open-external.svg'
import Download from './assets/download.svg?component'
import ArrowRight from './assets/arrow-right.svg'
import CheckmarkCircle from './assets/checkmark-circle.svg'
import XIcon from '@/assets/icons/x.svg'

import WidgetsMainScreen from './assets/mods/widgets-layer-main.webp'
import WidgetsBackScreen from './assets/mods/widgets-layer-back.webp'

import EyeMarkerMain from './assets/mods/eye-marker-install-main.webp'
import EyeMarkerBack from './assets/mods/eye-marker-install-back.webp'

import AnalyticsMain from './assets/mods/analytics-main.webp'
import AnalyticsBack1 from './assets/mods/analytics-back-1.webp'
import AnalyticsBack2 from './assets/mods/analytics-back-2.webp'


import ModCard from './components/modCard/ModCard.vue'
import InstallBackground from './components/InstallBackground.vue'
import { useBackground } from '@/shared/uiKit/pageBackground/useBackground'
import { computed, nextTick, onMounted, ref, watch, useTemplateRef } from 'vue'
import { markdownComponent, type MarkdownModule } from '@/shared/ui/markdown'
import {
  analyticsMod, getModFile, latestMods, lestaMods, type Mod, type ModInfo,
  otherModsUnion, otherModsUnionMap, positionsMod, supportsGame, wgMods, widgetsMod,
} from './mods/mods'
import { useI18n } from '@/shared/i18n/useI18n'
import i18n from './mods/i18n.json'
import { useLocalStorage } from '@vueuse/core'
import Checkbox from '@/shared/ui/checkbox/Checkbox.vue'
import ModalWindow from '@/shared/ui/modalWindow/ModalWindow.vue'
import ModDetailsFooter from './components/ModDetailsFooter.vue'
import { INSTALL_URL, POSITIONS_URL } from '@/shared/external/externalUrl'
import { button, simpleContextMenu } from '@/shared/uiKit/contextMenu/simpleContextMenu'
import { latestGameVersion } from '@/shared/game/domain/gameVersion'
import ExportArchive from './components/exportArchive/ExportArchive.vue'
import InstallMods from './components/InstallMods.vue'
import SelectFolderError from './components/SelectFolderError.vue'
import { showFocusEffect } from '@/shared/uiKit/focusEffect/focusEffect'
import { useRoute, useRouter } from 'vue-router'
import { setFeatureVisit } from '@/shared/uiKit/newFeatureBadge/newFeatureBadge'
import { GameVendor } from '@/shared/game/domain/wot'

setFeatureVisit('mod-installer')
useBackground(InstallBackground, { placement: 'page' })

const modCheckboxColors = { accentColor: '#34ff59', checkmarkColor: '#102b19' }

const displayType = useLocalStorage<'detail' | 'table'>('install:otherModsDisplayType', 'table')
const preferredGameVendor = ref<GameVendor | 'unknown'>('unknown')
const enabledMods = useLocalStorage('install:enabledMods', new Map<string, boolean>())
const selectedModTag = ref<string>()
const selectFolderErrorRootHandle = ref<null | FileSystemDirectoryHandle>(null)

const { t } = useI18n(i18n)

const mainMods = [widgetsMod, analyticsMod, positionsMod]
const modsNames = [...otherModsUnion, ...mainMods].map(m => m.tag)
const { isBrowserSupported, requestGameFolderAccess, gameInfo, installMod, close, checkedMods } = useInstaller(modsNames)

watch(gameInfo, info => {
  if (!info) return preferredGameVendor.value = 'unknown'
  preferredGameVendor.value = gameVendor(info.realm)

}, { immediate: true })

const displayedModsList = computed<{
  tag: string,
  source: ModInfo['source'],
  support: 'mt-only' | 'wot-only' | undefined,
  required?: string[],
  version: string,
  date: string
}[]>(() => {

  if (preferredGameVendor.value === 'unknown')
    return otherModsUnion.map(mod => {
      const mtmod = getModFile(mod.tag, 'mt')
      const wotmod = getModFile(mod.tag, 'wot')

      const latest = (() => {
        if (!mtmod || !wotmod) return mtmod ?? wotmod
        return dotSeparatedCompare(mtmod.version, wotmod.version) === 1 ? mtmod : wotmod
      })()

      if (!latest) return null

      return {
        tag: mod.tag,
        source: mod.source,
        support: mod.support,
        required: [...mod.required],
        version: latest.version,
        date: latest.date,
      }
    }).filter(m => m !== null)


  const vendor = preferredGameVendor.value
  const targetModsCollection = vendor === 'mt' ? lestaMods : wgMods

  return targetModsCollection.map(m => {
    const target = getModFile(m.tag, vendor)
    if (!target) return null

    return {
      tag: m.tag,
      source: m.source,
      support: undefined,
      version: target.version,
      date: target.date,
    }
  }).filter(m => m !== null)

})

const wotstatModTags = [
  'wotstat.analytics',
  'wotstat.widgets',
  'wotstat.positions',
  // 'wotstat.map-viewer',
  // 'wotstat.spotting-points',
  // 'wotstat.vegetation',
  'wotstat.lootbox-open-multiplier',
]

const serviceModTags = [
  'izeberg.modssettingsapi',
  'me.poliroid.modslistapi',
  'net.openwg.gameface',
  'wotstat.data-provider',
]

const displayedModGroups = computed(() => [
  {
    title: 'От WotStat',
    showAuthor: false,
    mods: wotstatModTags
      .map(tag => displayedModsList.value.find(mod => mod.tag === tag))
      .filter(mod => mod !== undefined),
  },
  {
    title: 'Служебные',
    showAuthor: true,
    mods: serviceModTags
      .map(tag => displayedModsList.value.find(mod => mod.tag === tag))
      .filter(mod => mod !== undefined),
  },
].filter(group => group.mods.length > 0))

const selectedModInDetail = computed(() =>
  displayedModsList.value.find(mod => mod.tag === selectedModTag.value) ?? displayedModGroups.value[0]?.mods[0] ?? null
)

const mdDescriptions = import.meta.glob<MarkdownModule>('./mods/details/ru/*.md', { eager: true })
const modDetails = new Map(Object.entries(mdDescriptions).map(([path, md]) => [
  path, { title: md.attributes.title, component: markdownComponent(md) }
]))

const detailDescription = computed(() => getModDetails(selectedModInDetail.value?.tag))
const route = useRoute()
const router = useRouter()
const popupModTag = computed(() => modsNames.find(tag => modSlug(tag) === route.params.mod))
const popupMod = computed(() => {
  const tag = popupModTag.value
  const mainMod = mainMods.find(mod => mod.tag === tag)
  if (!mainMod) return displayedModsList.value.find(mod => mod.tag === tag)

  const file = preferredModFile(mainMod.tag)
  if (!file) return
  return { ...mainMod, version: file.version, date: file.date, support: undefined }
})
const popupDescription = computed(() => getModDetails(popupModTag.value))
const modDetailsOpen = computed(() => !!popupDescription.value)
const popupTitle = computed(() => {
  const tag = popupModTag.value
  if (!tag) return ''
  return popupDescription.value?.title ?? t(`name:${tag}`)
})

function getModDetails(tag?: string) {
  if (!tag) return
  return modDetails.get(`./mods/details/ru/${tag}.md`)
}

function modSlug(tag: string) {
  return tag.slice(tag.lastIndexOf('.') + 1)
}

function installLocation(mod = '') {
  return { name: 'install', params: { mod }, query: route.query, hash: route.hash }
}

function openModDetails(tag: string) {
  if (!getModDetails(tag)) return
  return router.push(installLocation(modSlug(tag)))
}

function closeModDetails() {
  const location = installLocation()
  if (router.options.history.state.back === router.resolve(location).fullPath) return router.back()
  return router.replace(location)
}

const selectedMods = computed(() => [...enabledMods.value]
  .filter(([tag, enabled]) => enabled && modsNames.includes(tag))
  .map(([tag]) => tag)
)

const dependencies = computed(() => dependenciesForMods(selectedMods.value, preferredGameVendor.value))
const targetInstallMods = computed(() =>
  filterModsForGame([...selectedMods.value, ...dependencies.value], preferredGameVendor.value)
)

function filterModsForGame(mods: string[], vendor: GameVendor | 'unknown') {
  return mods.filter(tag => modsNames.includes(tag) && (vendor === 'unknown' || supportsGame(tag, vendor)))
}

function dependenciesForMods(mods: string[], vendor: GameVendor | 'unknown') {
  const dependencies = new Set<string>()
  const stack = [mods]

  while (stack.length > 0) {
    const current = stack.pop() || []
    for (const dep of current) {
      if (!dependencies.has(dep)) {
        dependencies.add(dep)
        const depInfo = otherModsUnionMap.get(dep)
        if (!depInfo) continue
        const targetRequired = {
          'mt': depInfo.lestaRequired,
          'wot': depInfo.wgRequired,
          'unknown': depInfo.required
        }[vendor]

        stack.push(targetRequired)
      }
    }
  }

  for (const mod of mods) dependencies.delete(mod)

  return dependencies
}

function toggleMod(tag: string) {
  enabledMods.value.set(tag, !enabledMods.value.get(tag))
}

function preferredModFile(tag: string) {
  const vendor = preferredGameVendor.value
  if (vendor !== 'unknown') return getModFile(tag, vendor)
  return getModFile(tag, 'mt') ?? getModFile(tag, 'wot')
}

function version(tag: string) {
  return preferredModFile(tag)?.version
}

function installedVersion(tag: string) {
  return checkedMods.value.get(tag === 'wotstat.analytics' ? 'mod.wotStat' : tag)
}

function canUpdate(tag: string) {
  const installed = installedVersion(tag)
  const latestVersion = version(tag)

  if (!installed || !latestVersion) return false
  return dotSeparatedCompare(installed, latestVersion) === -1
}

async function selectFolder() {
  await requestGameFolderAccess(handle => {
    selectFolderErrorRootHandle.value = handle
  })
}

const installPopupShown = ref(false)
async function install() {
  installPopupShown.value = true
}

function onClickDownload(event: MouseEvent, tag: string) {
  const mtmod = getModFile(tag, 'mt')
  const wotmod = getModFile(tag, 'wot')

  function beginDownload(target: Mod | undefined) {
    if (!target) return console.warn(`Mod ${tag} does not have an available file for ${preferredGameVendor.value}`)

    const url = `${INSTALL_URL}/${target.url}`
    const a = document.createElement('a')
    a.href = url
    a.download = target.filename
    a.click()
  }

  if (preferredGameVendor.value !== 'unknown')
    return beginDownload(preferredGameVendor.value === 'mt' ? mtmod : wotmod)

  if (!mtmod || !wotmod)
    return beginDownload(mtmod ?? wotmod)

  simpleContextMenu({
    position: (event.currentTarget as HTMLElement).getBoundingClientRect(),
    alignY: 'bottom'
  }, [
    button('Lesta', () => {
      preferredGameVendor.value = 'mt'
      beginDownload(mtmod)
    }),
    button('Wargaming', () => {
      preferredGameVendor.value = 'wot'
      beginDownload(wotmod)
    }),
  ])
}

const archiveDownload = ref<{ mods: string[], vendor: GameVendor } | null>(null)

function downloadArchive(event: MouseEvent) {
  function beginDownload(vendor: GameVendor) {
    const required = dependenciesForMods(selectedMods.value, vendor)
    const mods = filterModsForGame([...selectedMods.value, ...required], vendor)

    archiveDownload.value = { mods, vendor }
  }

  if (preferredGameVendor.value !== 'unknown')
    return beginDownload(preferredGameVendor.value)

  const lestaAvailable = selectedMods.value.every(tag => getModFile(tag, 'mt'))
  const wargamingAvailable = selectedMods.value.every(tag => getModFile(tag, 'wot'))
  if (lestaAvailable !== wargamingAvailable)
    return beginDownload(lestaAvailable ? 'mt' : 'wot')

  simpleContextMenu({
    position: { x: event.clientX, y: event.clientY }
  }, [
    button('Lesta', () => {
      preferredGameVendor.value = 'mt'
      beginDownload('mt')
    }),
    button('Wargaming', () => {
      preferredGameVendor.value = 'wot'
      beginDownload('wot')
    }),
  ])
}

const anyPopupShown = computed(() =>
  modDetailsOpen.value || archiveDownload.value !== null || installPopupShown.value || selectFolderErrorRootHandle.value !== null
)


const analyticsModCard = useTemplateRef<InstanceType<typeof ModCard>>('analyticsModCard')
const widgetsModCard = useTemplateRef<InstanceType<typeof ModCard>>('widgetsModCard')
const positionsModCard = useTemplateRef<InstanceType<typeof ModCard>>('positionsModCard')

function enableOnly(tags: string[]) {
  enabledMods.value.clear()
  for (const tag of tags) enabledMods.value.set(tag, true)
}

onMounted(() => {
  const { preset } = route.query

  if (!preset) return


  switch (preset) {
    case 'analytics':
      showFocusEffect(analyticsModCard.value?.$el as HTMLElement)
      enableOnly(['wotstat.analytics'])
      break

    case 'widgets':
      showFocusEffect(widgetsModCard.value?.$el as HTMLElement)
      enableOnly(['wotstat.widgets'])
      break

    case 'widgets-analytics':
      showFocusEffect(analyticsModCard.value?.$el as HTMLElement)
      showFocusEffect(widgetsModCard.value?.$el as HTMLElement)
      enableOnly(['wotstat.widgets', 'wotstat.analytics'])
      break

    case 'positions':
      showFocusEffect(positionsModCard.value?.$el as HTMLElement)
      enableOnly(['wotstat.positions', 'izeberg.modssettingsapi', 'me.poliroid.modslistapi'])
      break

    case 'settings':

      function focusAnim() {
        const element = document.querySelector('.mod-izeberg-modssettingsapi')
        if (!element) return

        element.scrollIntoView({ behavior: 'smooth', block: 'center' })
        enableOnly(['izeberg.modssettingsapi', 'me.poliroid.modslistapi'])
        setTimeout(() => showFocusEffect(element as HTMLElement), 300)
      }

      if (displayedModsList.value.length > 0) {
        focusAnim()
      } else {
        const unwatch = watch(() => displayedModsList.value, (mods) => {
          if (mods.length == 0) return
          unwatch()
          nextTick(() => focusAnim())
        })
      }
      break

    default:
      break
  }
})

</script>


<style lang="scss" scoped>
.main-mods .header h5 button,
.other-mods .name button {
  font: inherit;
  text-align: inherit;

  &:hover {
    text-decoration: underline;
  }
}

.main-mods {
  .header {
    display: flex;
    align-items: center;

    h5 {
      display: flex;
      align-items: center;
      margin: 0;
      font-size: 1em;
      flex: 1;

      a {
        display: flex;
        align-items: center;
        gap: 0.4em;
        color: inherit;

        &:hover {
          color: white;
          text-decoration: underline;
        }
      }

      .open-external {
        width: 13px;
        height: 13px;
        fill: currentColor;
      }
    }

    a.circle {
      color: white;
      transition: filter 0.2s ease-out;

      svg {
        position: relative;
        z-index: 1;
      }

      &:hover {
        position: relative;

        &::before {
          content: '';
          background-color: rgba(255, 255, 255, 0.1);
          position: absolute;
          inset: -6px;
          border-radius: 50%;
        }
      }
    }

    .github {
      display: block;
      width: 20px;
      height: 20px;
    }

  }

  .badges {
    margin-top: 0.5em;
    margin-bottom: -0.5em;
    display: flex;
    align-items: center;
    gap: 0.5em;
    flex-wrap: wrap;

    .badge {
      padding: 0.35em 0.5em;
      border-radius: 5px;
      font-size: 0.8em;
      font-weight: bold;
      line-height: 1.2;
      text-box-edge: cap alphabetic;
      text-box-trim: trim-both;
      white-space: nowrap;

      &.blue {
        background-color: #2081f1;
        color: white;
      }

      &.yellow {
        background-color: #9a00c9;
        color: white;
      }

      &.green {
        background-color: #2cb030;
        color: white;
      }
    }

    .download {
      width: 20px;
      height: 20px;
      display: block;
      fill: rgb(255, 255, 255);
      cursor: pointer;
      transition: filter 0.2s ease-out;
      padding: 5px;
      margin: -5px;
      margin-left: auto;

      &:hover {
        background-color: rgba(255, 255, 255, 0.1);
        border-radius: 5px;
      }
    }
  }
}


.page {
  --install-card-surface: linear-gradient(125deg, rgb(160 187 173 / 10%), rgb(149 171 162 / 5%));
  --install-card-outline-color: rgb(172 195 183 / 12%);
  --install-card-outline: inset 0 0 0 1px var(--install-card-outline-color);

  max-width: 1000px;
  margin: auto;
  padding: 1em;
  padding-bottom: 10px;

  >.card {
    background: var(--install-card-surface);
    box-shadow: var(--install-card-outline), 0 1px 2px #0002;
  }

  h3 {
    margin: 0;
  }

  h4 {
    margin: 0.5rem 0;
  }

  .space {
    margin: 1rem 0;
  }

  .large-space {
    margin: 3rem 0;
  }

  button.header-button {
    background: transparent;
    border: none;
    padding: 6px;
    border-radius: 8px;

    svg {
      width: 25px;
      fill: currentColor;
      display: block;
    }

    &:hover {
      background: rgba(255, 255, 255, 0.05);
    }
  }

  .select-folder {
    .select {
      display: flex;
      align-items: flex-end;

      .primary {
        padding: 0.6em 1.2em;
      }
    }
  }

  .game-info {
    position: relative;

    .logo-container {

      .logo {
        height: 52.08px;
        display: block;
      }
    }

    .secondary {
      padding: calc(0.6em - 2px) 1.2em;
    }

    .info {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: space-between;

      .logo-name {
        height: 25px;
      }

      .version {
        line-height: 0.8;

        .bullet {
          margin: 0 0.8em;
          color: #888;
        }

        .badge {
          padding: 0.3em 0.5em;
          background-color: #4a90e2;
          color: white;
          border-radius: 5px;
          font-size: 0.8em;
          margin-left: 0.5em;
          font-weight: bold;
          line-height: 1;
          display: inline-flex;
          align-items: center;

          svg {
            width: 12px;
            height: 12px;
            fill: currentColor;
            margin-left: -0.2em;
            margin-right: 0.2em;
            display: block;
          }
        }
      }
    }

    .change {
      display: flex;
      align-items: flex-end;
    }

    .close {
      background: none;
      border: none;
      cursor: pointer;
      position: absolute;
      top: 10px;
      right: 10px;
      padding: 5px;
      background-color: rgb(255, 255, 255, 0.1);
      border-radius: 50%;

      svg {
        width: 18px;
        height: 18px;
        fill: currentColor;
        display: block;
      }

      transition: background-color 0.1s ease-out;

      &:hover {
        background-color: rgba(255, 255, 255, 0.2);
      }
    }
  }

  .preferred-game {

    display: flex;
    justify-content: space-between;
    align-items: center;

    .switcher {
      display: flex;

      button {
        display: flex;
        gap: 0.5em;
        align-items: center;
        padding: 10px;
        border-radius: 0;
        border: none;
        width: 150px;
        background: #1a1a1a;

        .logo {
          height: 20px;
          display: block;
        }

        .logo-name {
          height: 15px;
          display: block;
        }

        &.mt {
          border-top-left-radius: 10px;
          border-bottom-left-radius: 10px;
          justify-content: right;
        }

        &.wot {
          border-top-right-radius: 10px;
          border-bottom-right-radius: 10px;

          .logo-name {
            height: 17px;
          }
        }

        &.divider {
          width: 40px;
          display: flex;
          justify-content: center;
          align-items: center;
          font-weight: bold;
        }

        &.active {
          background: #4a90e2;
        }

      }
    }
  }

  .main-mods {
    display: flex;
    gap: 1em;

    .mod {
      flex: 1;
      padding: 0;

      .image {
        height: 200px;
        border-top-left-radius: 15px;
        border-top-right-radius: 15px;
        overflow: hidden;

        img {
          display: block;
          width: 100%;
          height: 100%;
          scale: 1.02;
          object-fit: cover;
        }
      }

      .info {
        padding: 1em;

        .header {
          display: flex;
          align-items: center;

          h5 {
            font-size: 1em;
            flex: 1;
          }

          .github {
            display: block;
            width: 20px;
            height: 20px;
          }
        }
      }
    }

    @media screen and (max-width: 800px) {
      flex-direction: column;
      gap: 2em
    }
  }

  .other-mods {
    table {
      width: 100%;
      margin-top: 0.75rem;
      border-collapse: collapse;
      table-layout: fixed;
      font-size: 14px;

      &+table {
        margin-top: 2.5rem;
      }

      col {
        &.selection {
          width: 41px;
        }

        &.author {
          width: 6rem;
        }

        &.version {
          width: 4.5rem;
        }

        &.source {
          width: 5rem;
        }

        &.action {
          width: 2.5rem;
        }
      }

      thead {
        th {
          padding: 0.5em;
          text-align: left;
        }

        .group-title {
          padding-left: 0;
        }
      }

      tbody {
        tr {
          cursor: pointer;

          &:hover {
            background: rgba(255, 255, 255, 0.05);

            td {
              border-bottom: 1px solid transparent !important;
            }
          }

          &:has(+tr:not(:hover)) {
            td {
              border-bottom: 1px solid #353535;
            }
          }
        }
      }

      tr {
        border-radius: 10px;

        td {
          padding: 0.7em 0.5em;
          border-bottom: 1px solid transparent;

          .details-link {
            display: inline-block;
            font: inherit;
          }
        }
      }

      td {
        &:first-child {
          // Учитываем расстояние от начала текстового блока до первой буквы.
          padding-left: 1.5px;
          padding-right: 0;
          border-top-left-radius: 10px;
          border-bottom-left-radius: 10px;
        }

        &:nth-child(2) {
          padding-left: 0;
        }

        &:last-child {
          padding-right: 0;
          border-top-right-radius: 10px;
          border-bottom-right-radius: 10px;
        }

        .download {
          width: 18px;
          height: 18px;
          display: block;
          fill: currentColor;
          cursor: pointer;
          transition: filter 0.2s ease-out;
          padding: 5px;
          margin: -5px;
          margin-right: 8px;
          margin-left: -10px;

          &:hover {
            background-color: rgba(255, 255, 255, 0.1);
            border-radius: 5px;
          }
        }
      }

      .checkbox {
        width: fit-content;
        margin-inline: auto;
      }

      .name {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px 8px;
        font-size: 16px;
        font-weight: bold;

        .badge {
          padding: 0.4em 0.5em;
          background-color: #4a90e2;
          color: white;
          border-radius: 999px;
          font-size: 0.7em;
          line-height: 1.2;
          text-align: center;
          text-box-edge: cap alphabetic;
          text-box-trim: trim-both;

          &.installed {
            background-color: rgb(18, 178, 69);
          }

          &.update {
            background-color: rgb(27, 114, 255);
          }
        }

        .versions {
          white-space: nowrap;

          .arrow-right {
            width: 1em;
            height: 1em;
            fill: currentColor;
            vertical-align: -0.15em;
          }
        }
      }

      .description {
        color: #b8b8b8;
      }

      @media screen and (max-width: 800px) {
        .author {
          display: none;
        }
      }

      @media screen and (max-width: 500px) {
        .version {
          display: none;
        }
      }
    }

    .switcher {
      display: flex;
      align-items: center;

      button {
        &.active {
          background: rgba(255, 255, 255, 0.1);
        }
      }
    }

    .detailed {
      display: flex;
      gap: 1em;
      margin-top: 1em;

      .info {
        width: 30%;
        min-width: 200px;

        .list {
          display: flex;
          flex-direction: column;
          position: sticky;
          top: calc(var(--header-height) + 20px);

          .group+.group {
            margin-top: 0.75em;
          }

          .group-heading {
            margin: 0;
            padding: 0.5em 1rem;
            color: #b8b8b8;
            font-size: 0.875rem;
            font-weight: 600;
          }

          .element {
            border-radius: 10px;
            padding: 0.7em 1em;
            cursor: pointer;
            user-select: none;
            display: flex;
            align-items: center;

            .checkbox {
              margin-left: -0.2em;
              margin-right: 0.7em;
            }

            .badge {
              margin-left: auto;
              padding: 0.2em 0.5em;
              border-radius: 5px;
              font-size: 0.8em;
              color: white;

              svg {
                display: block;
                width: 15px;
                height: 15px;
              }

              &.can-update {
                background-color: rgb(27, 114, 255);
                fill: currentColor;
              }

              &.installed {
                background-color: rgb(18, 178, 69);
              }
            }

            &:hover {
              background-color: rgba(255, 255, 255, 0.025);
            }

            &.selected {
              background-color: rgba(255, 255, 255, 0.05);
            }

            &.selected,
            &:hover {
              &+.separator {
                background-color: transparent;
              }
            }
          }

          .separator {
            background-color: #ffffff18;
            height: 1px;
            margin: 0;
            margin-bottom: -1px;

            &:last-child {
              display: none;
            }

            &:has(+.element:hover),
            &:has(+.element.selected) {
              background-color: transparent;
            }

          }
        }
      }

      .detail {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-width: 0;
        height: 800px;

        h1 {
          flex: none;
          margin: 0 0 0.5em;
          font-size: 1.4em;
        }

        .markdown {
          min-height: 0;
          overflow-y: auto;
          scrollbar-gutter: stable;
          padding-right: 5px;

          :deep(blockquote) {
            background-color: rgba(255, 255, 255, 0.04);
          }
        }

        .footer-info {
          flex: none;
          border-top: 1px solid #353535;
          margin-top: 1em;
          padding-top: 1em;
        }
      }
    }

    .checkbox {
      min-height: 0;
      padding: 0;
      transition: opacity 0.15s ease-in;

      &.is-dependency {
        --checkbox-border-transition-duration: 0s;

        opacity: 0.4;
        transition-duration: 0s;
      }
    }
  }

  .install-footer {
    position: sticky;
    bottom: 10px;
    background: linear-gradient(110deg, #18212c, #212b2d);
    padding: 1em;
    z-index: 100;
    border-radius: 15px;
    box-shadow: inset 0 0 0 1px rgb(166 185 198 / 12%), 0 4px 20px #0004;
    display: flex;
    gap: 1em;

    @media screen and (max-width: 768px) {
      flex-direction: column;
    }


    .info {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 0.5em;

      h4 {
        margin: 0;
        line-height: 1;
      }

      p {
        line-height: 1.2;

        .badge {
          padding: 0.2em 0.5em;
          background-color: #4a90e2;
          color: white;
          border-radius: 5px;
          font-size: 0.8em;
          font-weight: bold;
          line-height: 1.2;
        }

        a {
          color: #ff741d;
          text-decoration: none;
          font-weight: bold;
          cursor: pointer;

          &:hover {
            text-decoration: underline;
          }
        }
      }
    }

    .buttons {
      display: flex;
      gap: 1em;
      align-items: flex-end;
    }
  }
}

.other-mods table a,
.other-mods .details-link,
.markdown :deep(a),
.footer-info :deep(a) {
  color: #4a90e2;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}

.markdown {
  :deep(.markdown-alert) {
    margin-right: 0;
    background-color: color-mix(in srgb, var(--markdown-alert-border) 4%, transparent);
  }

  :deep(code) {
    background-color: rgb(255 255 255 / 5%);
    background-clip: padding-box;
    border-color: rgb(255 255 255 / 12%);
  }
}

.mod-details-popup {
  .markdown> :deep(p:first-child) {
    margin-top: 0;
  }

  .footer-info {
    padding: 10px 15px 15px;
  }
}

button {

  &.primary,
  &.secondary {
    color: white;
    position: relative;
    background: transparent;
    font-weight: bold;
    border: none;
    padding: 0.9em 1.2em;
    border-radius: 8px;
    cursor: pointer;
    font-size: 14px;
    z-index: 3;

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -2;
      border-radius: 8px;
    }

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      border-radius: 8px;
      opacity: 0;
      transition: opacity 0.2s ease-out;
    }
  }

  &.primary {

    &::before {
      background: linear-gradient(0deg, #ff3c00, #ff651d);
    }

    &::after {
      background: linear-gradient(0deg, #ff561d, #ff8c28);
    }

    &:hover {
      &::after {
        opacity: 1;
      }
    }

    &[disabled] {
      opacity: 0.5;
      cursor: not-allowed;

      &::after {
        opacity: 0.5;
      }
    }

  }

  &.secondary {
    padding: calc(0.9em - 2px) 1em;
    border: 2px solid #ff3c00;
    position: relative;

    &::before {
      background: #1a1a1a;
      border-radius: 6px;
      opacity: 1;
    }

    &::after {
      background: linear-gradient(0deg, #ff561d, #ff8c28);
      inset: -2px;
    }

    &:not([disabled]) {
      &:hover {
        &::after {
          opacity: 1;
        }
      }
    }

    &[disabled] {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }
}
</style>
