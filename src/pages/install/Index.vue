<template>
  <div class="page">
    <h1>Установка модов</h1>
    <p>Вы можете установить моды прямо через браузерный веб-установщик или скачать файлами и установить вручную.</p>

    <div class="space"></div>

    <div class="select-folder card" v-if="isBrowserSupported && !gameInfo">
      <div class="flex">
        <div class="flex-1">
          <h3>Предоставьте доступ к папке с игрой</h3>
          <p>Выберите папку, в которую установлена игра</p>
        </div>

        <div class="select">
          <button @click="selectFolder" class="primary" :disabled="!isInitialized || checkingFolder">Выбрать</button>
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
      <ModCard :image="modPreviews[widgetsMod.tag]"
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
          <p>{{ t('short:wotstat.widgets') }}</p>
          <div class="badges">
            <div class="badge blue" v-if="version('wotstat.widgets')"> v{{ version('wotstat.widgets') }}</div>
            <Download class="download" @click.stop="e => onClickDownload(e, 'wotstat.widgets')" />
          </div>
        </template>
      </ModCard>

      <ModCard :image="modPreviews[analyticsMod.tag]"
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
          <p>{{ t('short:wotstat.analytics') }}</p>
          <div class="badges">
            <div class="badge blue" v-if="version('wotstat.analytics')">v{{ version('wotstat.analytics') }}</div>
            <Download class="download" @click.stop="e => onClickDownload(e, 'wotstat.analytics')" />
          </div>
        </template>
      </ModCard>

      <ModCard :image="modPreviews[positionsMod.tag]"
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
          <p>{{ t('short:wotstat.positions') }}</p>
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
            class="cards header-button"
            :class="{ active: !showModsTable }"
            @click="showModsTable = false">
            <GridIcon />
          </button>
          <button
            class="table header-button"
            :class="{ active: showModsTable }"
            @click="showModsTable = true">
            <ListIcon />
          </button>
        </div>
      </div>

      <DefineModCheckbox v-slot="{ tag }">
        <Checkbox
          v-bind="modCheckboxColors"
          :class="{ 'is-dependency': dependencies.has(tag) }"
          :model-value="enabledMods.get(tag) || dependencies.has(tag)"
          @update:model-value="toggleMod(tag)"
          @click.stop />
      </DefineModCheckbox>

      <div class="mod-view" :class="{ 'active-view': !showModsTable }">
        <div v-for="group in displayedModGroups" :key="group.title" class="mod-group">
          <h5 class="group-title">{{ group.title }}</h5>
          <div class="grid">
            <CompactModCard v-for="mod in group.mods"
              :key="mod.tag"
              :class="`mod-${mod.tag.replace('.', '-')}`"
              :mod
              :installed-version="installedVersion(mod.tag)"
              :has-details="!!getModDetails(mod.tag)"
              @click="toggleMod(mod.tag)"
              @details="openModDetails(mod.tag)"
              @download="onClickDownload">
              <ModCheckbox :tag="mod.tag" />
              <span v-if="newModTags.has(mod.tag) && !installedVersion(mod.tag)" class="new-badge">NEW</span>
              <template v-if="mod.tag === 'wotstat.vegetation'" #heading>
                <VegetationRulesTooltip :vendor="preferredGameVendor" />
              </template>
            </CompactModCard>
          </div>
        </div>
      </div>

      <div class="mod-view" :class="{ 'active-view': showModsTable }">
        <table v-for="group in displayedModGroups" :key="group.title" class="mod-group">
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
                <ModCheckbox :tag="mod.tag" />
              </td>
              <td>
                <p class="name">
                  <button v-if="getModDetails(mod.tag)" type="button" @click.stop="openModDetails(mod.tag)">
                    {{ t(`name:${mod.tag}`) }}
                  </button>
                  <template v-else>{{ t(`name:${mod.tag}`) }}</template>
                  <VegetationRulesTooltip v-if="mod.tag === 'wotstat.vegetation'" :vendor="preferredGameVendor" />
                  <span v-if="preferredGameVendor !== 'unknown' && canUpdate(mod.tag)" class="badge update">
                    Обновление
                    <span class="versions">
                      {{ installedVersion(mod.tag) }}
                      <ArrowRight class="arrow-right" />
                      {{ mod.version }}
                    </span>
                  </span>
                  <span v-else-if="installedVersion(mod.tag)" class="badge installed">Установлен</span>
                  <span v-else-if="newModTags.has(mod.tag)" class="new-badge">NEW</span>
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
      </div>
    </div>

    <div class="large-space"></div>

    <DefineInstallControls v-slot="{ visible, busy, buttonLabel, action, back }">
      <div v-if="isBrowserSupported" class="footer-info folder-step">
        <div class="info">
          <strong>Выберите папку с игрой</strong>
          <p>В ней должен быть файл Tanki.exe или WorldOfTanks.exe.</p>
        </div>
        <div class="actions">
          <button class="secondary" :disabled="checkingFolder" @click="back">Назад</button>
        </div>
      </div>
      <button v-if="visible"
        class="primary"
        :disabled="!isInitialized || checkingFolder || busy"
        @click="action">
        <Transition name="label">
          <span :key="buttonLabel">{{ buttonLabel }}</span>
        </Transition>
      </button>
    </DefineInstallControls>

    <div class="install-footer footer-steps" :class="{ choosing: choosingInstallFolder }">
      <div class="footer-info selection">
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
        <div class="actions">
          <button
            class="secondary"
            :disabled="targetInstallMods.length === 0 || latestMods.isFetching.value"
            @click="downloadArchive">Скачать архив</button>
        </div>
      </div>
      <InstallControls
        :visible="true"
        :busy="targetInstallMods.length === 0 || latestMods.isFetching.value || installPopupShown"
        :button-label="choosingInstallFolder ? folderButtonLabel : 'Установить'"
        :action="install"
        :back="() => choosingInstallFolder = false" />
    </div>

    <ModalWindow
      :display="!!pageInstallError"
      title="Установка модов"
      title-size="large"
      class="install-error-popup"
      @close="pageInstallError = ''">
      <p>{{ pageInstallError }}</p>
    </ModalWindow>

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
        <div
          class="footer-steps"
          :class="{ choosing: showFolderStep, installing: installingSingle }">
          <ModDetailsFooter
            :mod="popupMod"
            :installed-version="installedVersion(popupMod.tag)"
            :installed="popupInstalled"
            :install-result="installResult"
            :can-update="popupCanUpdate"
            @download="onClickDownload" />
          <InstallControls
            :visible="isBrowserSupported && canInstallFromDetails"
            :busy="installingSingle"
            :button-label="installButtonLabel"
            :action="installFromDetails"
            :back="cancelFolder" />
          <p v-if="incompatible" class="install-error">Мод недоступен для выбранной игры.</p>
          <p v-else-if="installError" class="install-error">
            {{ installError.message }}
            <template v-if="installError.blocked">
              Попробуйте другой браузер или
              <a @click.stop="onClickDownload($event, popupMod.tag)">скачайте вручную</a>.
            </template>
          </p>
        </div>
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
import { downloadMod } from './utils/downloader'
import MTLogo from './assets/mt-logo.svg'
import WOTLogo from './assets/wot-logo.svg'
import MTName from './assets/mt-name.svg'
import WOTName from './assets/wot-name.svg'
import GridIcon from './assets/grid.svg'
import ListIcon from './assets/list.svg'
import Github from './assets/github.svg'
import OpenExternal from './assets/open-external.svg'
import Download from './assets/download.svg?component'
import ArrowRight from './assets/arrow-right.svg'
import XIcon from '@/assets/icons/x.svg'

import { modPreviews } from './mods/previews'
import CompactModCard from './components/CompactModCard.vue'
import VegetationRulesTooltip from './components/VegetationRulesTooltip.vue'
import ModCard from './components/modCard/ModCard.vue'
import InstallBackground from './components/InstallBackground.vue'
import { useBackground } from '@/shared/uiKit/pageBackground/useBackground'
import { computed, nextTick, onMounted, onUnmounted, ref, watch, useTemplateRef } from 'vue'
import { markdownComponent, type MarkdownModule } from '@/shared/ui/markdown'
import {
  analyticsMod, installPresets, lestaMods, mainMods, type ModInfo, modSlug, modTagFromSlug, modTags,
  otherModsUnion, otherModsUnionMap, positionsMod, supportsGame, wgMods, widgetsMod,
} from './mods/mods'
import { getModFile, latestMods, type Mod } from './mods/latestMods'
import { useI18n } from '@/shared/i18n/useI18n'
import i18n from './mods/i18n.json'
import { createReusableTemplate, useLocalStorage } from '@vueuse/core'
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

setFeatureVisit('map-mods')
useBackground(InstallBackground, { placement: 'page' })

const [DefineInstallControls, InstallControls] = createReusableTemplate<{
  visible: boolean
  busy: boolean
  buttonLabel: string
  action: () => void
  back: () => void
}>()
const [DefineModCheckbox, ModCheckbox] = createReusableTemplate<{ tag: string }>()
const modCheckboxColors = { accentColor: '#34ff59', checkmarkColor: '#102b19' }

const showModsTable = useLocalStorage('install:showModsTable', false)
const preferredGameVendor = ref<GameVendor | 'unknown'>('unknown')
const enabledMods = useLocalStorage('install:enabledMods', new Map<string, boolean>())
const pageInstallError = ref('')
const choosingInstallFolder = ref(false)
const selectFolderErrorRootHandle = ref<null | FileSystemDirectoryHandle>(null)

const { t } = useI18n(i18n)

const {
  isBrowserSupported, isInitialized, checkingFolder, requestGameFolderAccess, gameInfo, installMod, close, checkedMods
} = useInstaller(modTags)

watch(gameInfo, info => {
  if (!info) return preferredGameVendor.value = 'unknown'
  preferredGameVendor.value = gameVendor(info.realm)
  choosingInstallFolder.value = false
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
  'wotstat.vegetation',
  'wotstat.map-viewer',
  'wotstat.spotting-points',
  'wotstat.lootbox-open-multiplier',
]

const newModTags = new Set([
  'wotstat.vegetation',
  'wotstat.map-viewer',
  'wotstat.spotting-points',
])

const serviceModTags = [
  'izeberg.modssettingsapi',
  'me.poliroid.modslistapi',
  'net.openwg.gameface',
  // 'wotstat.data-provider',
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

const mdDescriptions = import.meta.glob<MarkdownModule>('./mods/details/ru/*.md', { eager: true })
const modDetails = new Map(Object.entries(mdDescriptions).map(([path, md]) => [
  path, { title: md.attributes.title, component: markdownComponent(md) }
]))

const route = useRoute()
const router = useRouter()
const popupModTag = computed(() => modTagFromSlug(route.params.mod))
const popupMod = computed(() => {
  const tag = popupModTag.value
  const mainMod = mainMods.find(mod => mod.tag === tag)
  if (!tag) return
  if (!mainMod) {
    const displayed = displayedModsList.value.find(mod => mod.tag === tag)
    if (displayed) return displayed

    const mod = otherModsUnionMap.get(tag)
    const file = getModFile(tag, 'mt') ?? getModFile(tag, 'wot')
    if (mod && file) return { ...mod, tag, version: file.version, date: file.date }
    return
  }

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
  .filter(([tag, enabled]) => enabled && modTags.includes(tag))
  .map(([tag]) => tag)
)

const dependencies = computed(() => dependenciesForMods(selectedMods.value, preferredGameVendor.value))
const targetInstallMods = computed(() =>
  filterModsForGame([...selectedMods.value, ...dependencies.value], preferredGameVendor.value)
)

function filterModsForGame(mods: string[], vendor: GameVendor | 'unknown') {
  return mods.filter(tag => modTags.includes(tag) && (vendor === 'unknown' || supportsGame(tag, vendor)))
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

function modFileTag(tag: string) {
  return tag === 'wotstat.analytics' ? 'mod.wotStat' : tag
}

function installedVersion(tag: string) {
  return checkedMods.value.get(modFileTag(tag))
}

function canUpdate(tag: string) {
  const installed = installedVersion(tag)
  const latestVersion = version(tag)

  if (!installed || !latestVersion) return false
  return dotSeparatedCompare(installed, latestVersion) === -1
}

const choosingFolder = ref(false)
const installingSingle = ref(false)
const installResult = ref<'installed' | 'updated'>()
const installError = ref<{ message: string, blocked?: boolean }>()
const incompatible = computed(() => !!gameInfo.value && !!popupModTag.value && !preferredModFile(popupModTag.value))
const popupInstalled = computed(() => {
  const tag = popupModTag.value
  return !!tag && (!!installedVersion(tag) || !!gameInfo.value?.modsSet.has(modFileTag(tag)))
})

const popupCanUpdate = computed(() => !!popupModTag.value && canUpdate(popupModTag.value))
const canInstallFromDetails = computed(() => !incompatible.value && (!popupInstalled.value || popupCanUpdate.value))
const showFolderStep = computed(() => choosingFolder.value && !gameInfo.value)
const folderButtonLabel = computed(() => checkingFolder.value ? 'Проверяем…' : 'Выбрать папку')
const installButtonLabel = computed(() => {
  if (showFolderStep.value) return folderButtonLabel.value
  if (popupCanUpdate.value) return installingSingle.value ? 'Обновление…' : 'Обновить'
  return installingSingle.value ? 'Установка…' : 'Установить'
})

let singleDownload: AbortController | undefined
function cancelFolder() {
  choosingFolder.value = false
  installError.value = undefined
}

watch(popupModTag, () => {
  installResult.value = undefined
  cancelFolder()
  singleDownload?.abort()
})
onUnmounted(() => singleDownload?.abort())

async function selectFolder() {
  try {
    return await requestGameFolderAccess(handle => {
      selectFolderErrorRootHandle.value = handle
    })
  } catch (error) {
    console.warn('Не удалось открыть папку игры', error)
    pageInstallError.value = 'Не удалось открыть папку игры. Разрешите браузеру читать и изменять файлы в этой папке.'
    return false
  }
}

async function installFromDetails() {
  const tag = popupModTag.value
  if (!tag || installingSingle.value || checkingFolder.value || !canInstallFromDetails.value) return
  installError.value = undefined
  if (!gameInfo.value && !choosingFolder.value) {
    choosingFolder.value = true
    return
  }

  const updating = popupCanUpdate.value
  const controller = new AbortController()
  let savingFile = false
  singleDownload = controller
  installingSingle.value = true
  try {
    if (!gameInfo.value) {
      const selected = await requestGameFolderAccess(handle => {
        if (controller.signal.aborted) return
        const message = handle.name.toLowerCase() === 'mods'
          ? 'Игра не найдена. Выберите корневую папку игры, а не папку mods.'
          : 'Выберите корневую папку игры.'
        installError.value = { message }
      })
      if (!selected) return
    }

    const game = gameInfo.value
    if (!game || controller.signal.aborted || !canInstallFromDetails.value || updating !== popupCanUpdate.value) return

    const mod = await downloadMod(tag, gameVendor(game.realm), controller.signal)
    if (controller.signal.aborted || game !== gameInfo.value || !canInstallFromDetails.value) return

    savingFile = true
    await installMod(mod)
    if (!controller.signal.aborted && game === gameInfo.value)
      installResult.value = updating ? 'updated' : 'installed'
  } catch (error) {
    if (controller.signal.aborted) return
    const message = updating ? 'Не удалось обновить мод.' : 'Не удалось установить мод.'
    console.warn(message, tag, error)
    const cause = error instanceof AggregateError ? error.errors[0] : error
    const blocked = savingFile && cause instanceof DOMException &&
      ['AbortError', 'SecurityError', 'NotAllowedError'].includes(cause.name)
    installError.value = {
      blocked,
      message: blocked ? message : `${message} Проверьте подключение и доступ к папке игры.`
    }
  } finally {
    installingSingle.value = false
    singleDownload = undefined
  }
}

watch(targetInstallMods, mods => {
  if (!mods.length) choosingInstallFolder.value = false
})

const installPopupShown = ref(false)
async function install() {
  if (!isBrowserSupported.value) {
    pageInstallError.value = 'Браузер не поддерживает установку. Попробуйте другой браузер или скачайте архив.'
    return
  }
  if (!gameInfo.value) {
    if (!choosingInstallFolder.value) {
      choosingInstallFolder.value = true
      return
    }
    if (!await selectFolder()) return
  }

  if (!targetInstallMods.value.length) {
    pageInstallError.value = 'Выбранные моды недоступны для этой игры.'
    return
  }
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

  if (!mtmod || !wotmod) return beginDownload(mtmod ?? wotmod)

  if (preferredGameVendor.value !== 'unknown')
    return beginDownload(preferredGameVendor.value === 'mt' ? mtmod : wotmod)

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
  modDetailsOpen.value || !!pageInstallError.value || archiveDownload.value !== null || installPopupShown.value || selectFolderErrorRootHandle.value !== null
)


const mainModCards = new Map([
  [analyticsMod.tag, useTemplateRef<InstanceType<typeof ModCard>>('analyticsModCard')],
  [widgetsMod.tag, useTemplateRef<InstanceType<typeof ModCard>>('widgetsModCard')],
  [positionsMod.tag, useTemplateRef<InstanceType<typeof ModCard>>('positionsModCard')],
])

function enableOnly(tags: string[]) {
  enabledMods.value.clear()
  for (const tag of tags) enabledMods.value.set(tag, true)
}

onMounted(() => {
  const { preset } = route.query
  if (typeof preset !== 'string') return
  const tags = installPresets.get(preset)
  if (!tags) return

  if (preset !== 'settings') {
    for (const tag of tags) {
      const card = mainModCards.get(tag)?.value
      if (card) showFocusEffect(card.$el)
    }
    return enableOnly(tags)
  }

  const focusSettings = () => {
    const element = document.querySelector<HTMLElement>('.active-view .mod-izeberg-modssettingsapi')
    if (!element) return
    element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    enableOnly(tags)
    setTimeout(() => showFocusEffect(element), 300)
  }

  if (displayedModsList.value.length > 0) return focusSettings()
  const unwatch = watch(displayedModsList, mods => {
    if (!mods.length) return
    unwatch()
    nextTick(focusSettings)
  })
})

</script>


<style lang="scss" scoped>
@property --install-mod-fill-radius {
  syntax: '<percentage>';
  inherits: false;
  initial-value: 0%;
}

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
    align-items: flex-end;
    gap: 0.5em;

    .badge {
      padding: 0.35em 0.5em;
      border-radius: 5px;
      font-size: 0.8em;
      font-weight: bold;
      line-height: 1.2;
      text-box-edge: cap alphabetic;
      text-box-trim: trim-both;

      @container mod-container (max-width: 270px) {
        font-size: 0.75em;
      }

      &.blue {
        background-color: #2081f1;
        color: white;
      }

      &.yellow {
        background-color: #9a00c9;
        color: white;
        text-align: center;
      }

      &.green {
        background-color: #2cb030;
        color: white;
      }
    }

    .download {
      flex: none;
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
    display: grid;
    grid-template-columns: minmax(0, 1fr);

    .new-badge {
      padding: 3px 6px;
      border-radius: 20px;
      background: #2f80ed;
      color: white;
      font-size: 11px;
      font-weight: bold;
      line-height: 1;
    }

    // Общая высота нужна только для сохранения прокрутки внизу страницы.
    // Внутри каждого вида группы занимают свою естественную высоту.
    .mod-view {
      grid-area: 2 / 1;
      align-self: start;
      margin-top: 1rem;

      &:not(.active-view) {
        visibility: hidden;
        max-height: 100vh;
        overflow: clip;
      }
    }

    .mod-group {
      &+.mod-group {
        margin-top: 1.5rem;
      }

      .group-title {
        margin: 0;
        padding: 0 0 12px;
        font-size: 14px;
        line-height: 1.5;
        font-weight: bold;
      }

      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr));
        gap: 12px;

        .new-badge {
          position: absolute;
          top: 8px;
          right: 8px;
          box-shadow: 0 1px 5px #0006;
        }
      }
    }

    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      font-size: 14px;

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

      thead th {
        padding: 0 0.5em 12px;
        text-align: left;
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

        button:has(+ .rules-trigger) {
          flex: 1 1 min-content;
          max-width: max-content;
        }

        .badge,
        .new-badge {
          translate: 0 1px;
        }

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
    --action-width: 144px;
    --button-height: 44px;

    .selection {
      isolation: isolate;
      display: flex;
      align-items: center;
      gap: 1em;
    }

    .folder-step {
      margin: -1em;
      padding: 1em;
      border-radius: inherit;
      background: inherit;
      box-shadow: inset 0 0 0 1px rgb(166 185 198 / 12%);

      strong,
      p {
        color: white;
        font-size: 16px;
      }
    }

    .secondary {
      width: 138px;
      max-width: 100%;
    }

    @media (max-width: 768px) {
      position: static;

      .footer-info {
        flex-direction: column;
        align-items: stretch;
        justify-content: space-between;
        gap: 12px;
      }

      .footer-info .info {
        flex: none;
      }

      .actions {
        align-self: flex-end;
        max-width: calc(100% - var(--action-width) - 10px);
      }

      .primary {
        align-self: end;
      }
    }

    @media (max-width: 420px) {
      --action-width: 128px;

      button {
        padding: 0 6px;
        white-space: normal;
      }
    }

    .info {
      flex: 1;
      align-self: flex-start;
      display: flex;
      flex-direction: column;
      gap: 0.5em;

      h4,
      strong {
        margin: 0;
        line-height: 1;
        text-box: normal;
      }

      p {
        margin: 0;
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

.footer-steps {
  display: grid;
  grid-template-columns: minmax(0, 1fr);

  // Кнопка остаётся на месте, пока панель выбора перекрывает информацию о моде.
  .footer-info {
    grid-area: 1 / 1;
  }

  &:has(> .primary) :deep(.actions) {
    margin-right: calc(var(--action-width) + 10px);
  }

  .folder-step {
    z-index: 1;
    background: #212121;
    transition: opacity 0.16s ease, visibility 0s;
  }

  &:not(.choosing) .folder-step {
    visibility: hidden;
    pointer-events: none;
    opacity: 0;
    transition-delay: 0s, 0.16s;
  }

  &.choosing .footer-info:not(.folder-step) {
    pointer-events: none;
  }

  .primary {
    grid-area: 1 / 1;
    place-self: center end;
    width: var(--action-width);
    display: grid;
    place-items: center;
    overflow: hidden;

    @media (max-width: 550px) {
      align-self: end;
    }

    span {
      grid-area: 1 / 1;
    }

    .label-enter-active,
    .label-leave-active {
      transition: transform 0.2s ease, opacity 0.2s ease;
    }

    .label-enter-from {
      transform: translateY(100%);
      opacity: 0;
    }

    .label-leave-to {
      transform: translateY(-100%);
      opacity: 0;
    }
  }

  button {
    box-sizing: border-box;
    height: var(--button-height);
    padding: 0 14px;
    white-space: nowrap;
  }
}

.folder-step {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;

  >div:first-child {
    flex: 1 1 230px;
  }

  @media (max-width: 550px) {
    flex-direction: column;
    justify-content: space-between;
    align-items: stretch;

    >div:first-child {
      flex: none;
    }
  }

  strong {
    display: block;
    text-box: trim-both cap alphabetic;
  }

  p {
    margin: 6px 0 0;
    font-size: 13px;
    color: #bdbdbd;
  }

  .actions {
    display: flex;
    gap: 8px;
    margin-left: auto;
  }
}

:global(.install-error-popup.modal-window > .modal) {
  height: auto;
  width: 540px;
}

.mod-details-popup {
  .markdown> :deep(p:first-child) {
    margin-top: 0;
  }

  .footer-steps {
    --action-width: 136px;
    --button-height: 34px;
    padding: 10px 15px;
    transition: background-color 0.2s ease, box-shadow 0.2s ease;

    &.choosing,
    &.installing,
    &:has(.install-error) {
      background-color: rgb(0 0 0 / 12%);
      box-shadow: 0 -1px rgb(255 255 255 / 16%);
    }
  }

  .footer-steps.choosing .install-error {
    font-size: 13px;
  }

  .install-error {
    font-size: 16px;
    color: #ff6259;
    margin: 0;

    a {
      color: inherit;
      text-decoration: underline;
      text-underline-offset: 2px;
      cursor: pointer;

      &:hover {
        color: white;
      }
    }
  }
}
</style>
