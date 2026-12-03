<template>
  <LootboxList v-model="selectedContainer" class="lootbox-list" :without-test="!showTestData" />

  <div class="settings-line">
    <input type="checkbox" id="showTestData" v-model="showTestData" />
    <label for="showTestData">Учитывать данные с тестовых серверов</label>
  </div>

  <h2 class="page-title">Награды из коробок</h2>

  <div class="flex ver">
    <div class="card long">
      <GenericInfo :status="total.status" :value="total.data.count" :processor="createFixedSpaceProcessor(0)"
        description="Открытых коробок" color="green" />
    </div>

    <div class="flex hor-ver-small">
      <div class="card flex-1 order-small-3">
        <GenericInfo :status="mainStats.status" :value="mainStats.data.gold" description="Золото" color="orange"
          :processor="createLogProcessor()" />
      </div>
      <div class="card flex-1">
        <GenericInfo :status="mainStats.status" :value="mainStats.data.credits" description="Серебро" color="blue"
          :processor="createLogProcessor()" />
      </div>
      <div class="card flex-1">
        <GenericInfo :status="mainStats.status" :value="mainStats.data.freeXP" description="Свободный опыт"
          color="green" :processor="createLogProcessor()" />
      </div>
    </div>

    <div class="flex hor-ver-small">
      <div class="card flex-1 order-small-2">
        <GenericInfo :status="mainStats.status" :value="mainStats.data.prem" mini-data="дней" description="Премиум"
          color="yellow" :processor="createLogProcessor()" />
      </div>
      <div class="card flex-1">
        <GenericInfo :status="mainStats.status" :value="mainStats.data.vehicles" description="Танки" color="gold"
          :processor="createFixedSpaceProcessor(0)" />
      </div>
      <div class="card flex-1">
        <GenericInfo :status="mainStats.status" :value="mainStats.data.equipCoin" description="Компоненты"
          color="yellow" :processor="createLogProcessor()" />
      </div>
    </div>


    <!-- <SnowCardWrapper>
      <div class="card long">
        <GenericInfo :status="mainStats.status" :value="mainStats.data.mandarins"
          :processor="useFixedSpaceProcessor(0)" description="Новогодние мандарины на Лесте" color="gold" />
      </div>
    </SnowCardWrapper> -->
    <!-- <div class="card long">
      <GenericInfo :status="mainStats.status" :value="mainStats.data.equipCoin" description="Компоненты " color="yellow"
        :processor="useLogProcessor()" />
    </div> -->

    <i>* С учётом компенсаций. Танки только реально начисленные</i>
    <i>
      <ul class="margin-0">
        <li>k – тысяч</li>
        <li>M – миллионов</li>
        <li>B – миллиардов</li>
        <li>T – триллионов</li>
      </ul>
    </i>
  </div>

  <OpenByTable v-if="openWithStats.status == success && openWithStats.data.length" :localizer="lootboxLocalizer"
    :data="openWithStats.data" :showOther />

  <RerollTable v-if="rerollStats.status == success && rerollStats.data.length" :data="rerollStats.data"
    :localizer="lootboxLocalizer" :showOther />

  <StageVehicles v-if="selectedContainer.length === 1" :where="whereClause()" :query-options="queryOptions" />
  <p v-else>Для расчёта частот техники по этапам выберите один тип контейнера.</p>

  <h3>Общие частоты наград</h3>
  <p>Эта общая выборка объединяет этапы и включает гаранты. Она не показывает шанс обычного розыгрыша на конкретном этапе.</p>
  <template
    v-if="goldStats.data.length + creditsStats.data.length + freeXpStats.data.length + premStats.data.length > 0">
    <p>Столбик <b>«На X»</b> означает нормализованный процент. Это среднее количество ресурсов
      на коробку, выраженное в долях <b>X</b>; не вероятность получить пакет такого размера.
    </p>
    <p>При открытии пачкой награды записываются общей суммой. Вероятность конкретной награды для одной коробки из такой записи определить нельзя.</p>
  </template>
  <TableSection title="Другие контейнеры" v-bind="lootboxesStats" :localizer="lootboxLocalizer" :showOther />

  <TableSection title="Другие валюты" v-bind="currencyStats" :localizer="currenciesLocalizer" :by-number="1" :showOther
    :left-align="true" :count-getter="t => Number(t.split(':')[1])" />
  <TableSection title="Билеты" v-bind="entitlementsStats" :localizer="entitlementsLocalizer" :by-number="1" :showOther
    :left-align="true" :count-getter="t => Number(t.split(':')[1])" />
  <TableSection title="Мандарины" v-bind="mandarinStats" :by-number="1000" :showOther />
  <TableSection title="Техника" v-bind="vehiclesStats" :localizer="tankTagLocalizer" :showOther />
  <TableSection title="Золото" v-bind="goldStats" :by-number="1000" :showOther />
  <TableSection title="Серебро" v-bind="creditsStats" :by-number="100000" :showOther />
  <TableSection title="Боны" v-bind="crystalStats" :by-number="100" :showOther />
  <TableSection title="Свободный опыт" v-bind="freeXpStats" :by-number="10000" :showOther />
  <TableSection title="Премиум" v-bind="premStats"
    :localizer="(t) => t + ' ' + countLocalize(Number(t), 'день', 'дня', 'дней')" :by-number="1" :showOther />
  <TableSection title="Менеджмент" v-bind="managementStats" :localizer="managementLocalizer" :showOther />
  <TableSection title="Бустеры" v-bind="boostersStats" :localizer="boostersLocalizer" :showOther />
  <TableSection title="Учебные брошюры" v-bind="crewbooksStats" :localizer="crewbooksLocalizer" :showOther />
  <TableSection title="Расходники" v-bind="itemsStatsSorted" :localizer="itemsLocalizer" :left-align="true"
    :showOther />
  <TableSection title="Кастомизация" v-bind="customizationsStats" :localizer="customizationLocalizer" :left-align="true"
    :showOther />
  <TableSection title="Новогодние игрушни" v-bind="toysStats" :localizer="toysLocalizer" :left-align="true"
    :showOther />

</template>

<script lang="ts" setup>
import { useQueryStatParams } from '@/shared/legacyStatQuery/useQueryStatParams'
import GenericInfo from '@/pages/infographics/shared/widgets/GenericInfo.vue'
import { createFixedSpaceProcessor, createLogProcessor } from '@/shared/utils/processors/processors'
import { Status, dateToDbIndex, queryComputed, queryComputedFirst, success } from '@/db'
import { computed, ref } from 'vue'
import TableSection from './TableSection.vue'
import OpenByTable from './OpenByTable.vue'
import RerollTable from './RerollTable.vue'
import StageVehicles from './StageVehicles.vue'
import {
  countLocalize,
  crewBookName,
  entitlementsName,
  getBestLocalization,
  getTankName,
  selectArtefactsLocalization,
  selectCustomizationsLocalization,
  selectLootboxesLocalization,
  type LocalizedName
} from '@/shared/i18n/i18n'
import LootboxList from './lootboxList/Index.vue'
import { useQueryStorage } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { stringListParam } from '@/shared/legacyStatQuery/statQueryParams'
import { useLocalStorage } from '@vueuse/core'
import { useLootboxQueryOptions } from './useLootboxQueryOptions'
import { mandarinRewards, rewardQuery } from './rewardQuery'

const params = useQueryStatParams()
const queryOptions = useLootboxQueryOptions(params)
const showTestData = useLocalStorage('lootbox-show-test-data', false)

const localizationQueries = {
  Lootboxes: `select tag, name as locale from (${selectLootboxesLocalization})`,
  Customizations: `select tag, name as locale from (${selectCustomizationsLocalization})`,
  Artefacts: `select tag, name as locale from (${selectArtefactsLocalization})`,
  Toys: 'select tag, arrayZip(groupArray(name), groupArray(region)) as locale from Toys group by tag',
} as const

function localeFor(table: keyof typeof localizationQueries) {
  return localizationQueries[table]
}

const { params: { selectedContainer } } = useQueryStorage({
  selectedContainer: { ...stringListParam, label: 'selected-lootbox' }
}, { history: 'push' })

function whereClause(ignore: ('player' | 'tag' | 'date' | 'region')[] = []) {
  const result = []

  if (selectedContainer.value.length != 0 && !ignore.includes('tag')) {
    result.push(`containerTag in (${selectedContainer.value.map(x => `'${x}'`).join(', ')})`)
  }

  if (params.value.player && !ignore.includes('player')) {
    result.push(`playerName = '${params.value.player}'`)
  }

  const valueParams = params.value

  if (valueParams.period !== 'allTime' && !ignore.includes('date')) {
    if (valueParams.period.type == 'fromTo') {
      result.push(`id >= ${dateToDbIndex(valueParams.period.from)}`)
      result.push(`id <= ${dateToDbIndex(valueParams.period.to)}`)
    } else if (valueParams.period.type == 'fromToNow') {
      result.push(`id >= ${dateToDbIndex(valueParams.period.from)}`)
    }
  }

  if (!showTestData.value && !ignore.includes('region')) {
    result.push('region not in (\'CT\')')
  }

  return result.join(' and ') || 'true'
}

const total = queryComputedFirst(() => `
select sum(recordBoxCount) as count
from Event_OnLootboxOpen
where ${whereClause()} and isOpenSuccess
`, { count: 0 }, queryOptions)

const openWithStats = queryComputed<{ tag: string, locale: LocalizedName, count: number, successCount: number, totalCount?: number, totalSuccess?: number }>(() => {
  let where: string | null = whereClause(['tag'])
  if (where === 'true') where = null

  return where ? `
    with locales as (${localeFor('Lootboxes')})
    select tag, locale, count, successCount, totalCount, totalSuccess
    from (
        select tag, count, successCount, P2.count as totalCount, P2.successCount as totalSuccess
        from (
            select openByTag as tag, sum(recordBoxCount) as count, sumIf(recordBoxCount, isOpenSuccess) as successCount
            from Event_OnLootboxOpen
            where ${whereClause()} and openByTag != Event_OnLootboxOpen.containerTag
            group by tag
        ) as P
        join (
            select openByTag as tag, sum(recordBoxCount) as count, sumIf(recordBoxCount, isOpenSuccess) as successCount
            from Event_OnLootboxOpen
            where openByTag != Event_OnLootboxOpen.containerTag and ${whereClause(['date', 'player'])}
            group by tag
        ) as P2
        using tag
    ) as M
    left any join locales using tag
  ` : `
    with locales as (${localeFor('Lootboxes')})
    select tag, locale, count, successCount
    from (
        select openByTag as tag, sum(recordBoxCount) as count, sumIf(recordBoxCount, isOpenSuccess) as successCount
        from Event_OnLootboxOpen
        where ${whereClause()} and openByTag != Event_OnLootboxOpen.containerTag
        group by openByTag
    ) as M
    left any join locales using tag
`}, queryOptions)

const rerollStats = queryComputed<{ tag: string, locale: LocalizedName, count: number, rerollCount: number, totalCount?: number, totalReroll?: number }>(() => {
  let where: string | null = whereClause(['tag'])
  if (where === 'true') where = null

  return where ? `
    with lacale as (${localeFor('Lootboxes')})
    select tag, locale, count, rerollCount, totalCount, totalReroll
    from (
        select tag, count, rerollCount, P2.count as totalCount, P2.rerollCount as totalReroll
        from (
            select openByTag as tag, sum(recordBoxCount) as count, sumIf(recordBoxCount, not claimed) as rerollCount
            from Event_OnLootboxOpen
            where ${whereClause()}
            group by tag
        ) as P
        join (
            select openByTag as tag, sum(recordBoxCount) as count, sumIf(recordBoxCount, not claimed) as rerollCount
            from Event_OnLootboxOpen
            where ${whereClause(['date', 'player'])}
            group by tag
        ) as P2
        using tag
    ) as M
    left any join lacale using tag
    having rerollCount > 0 and totalReroll > 0
  ` : `
    with locales as (${localeFor('Lootboxes')})
    select tag, locale, count, rerollCount
    from (
        select containerTag as tag, sum(recordBoxCount) as count, sumIf(recordBoxCount, not claimed) as rerollCount
        from Event_OnLootboxOpen
        where ${whereClause()}
        group by containerTag
        having rerollCount > 0
    ) as M
    left any join locales using tag
  `
}, queryOptions)

const mainStats = queryComputedFirst(() => `
select
    sum(premiumPlus) as prem,
    sum(credits) as credits,
    sum(freeXP) as freeXP,
    sum(equipCoin) as equipCoin,
    sum(gold) as gold,
    sum(length(addedVehicles)) as vehicles,
    sum(arraySum(arrayFilter(t -> match(t.1, '^ny[0-9]{2}_mandarin$'), arrayZip(extra.tag, extra.count)).2)) as mandarins,
    sum(arraySum(arrayFilter(t -> match(t.1, '^ny[0-9]{2}_mandarin$'), arrayZip(compensatedToys.currency, compensatedToys.count)).2)) as compensatedMandarins
from Event_OnLootboxOpen
where ${whereClause()}
  `, { prem: 0, credits: 0, freeXP: 0, gold: 0, equipCoin: 0, vehicles: 0, mandarins: 0, compensatedMandarins: 0 }, queryOptions)

type Stats = {
  title: string,
  count: number,
  percent: number,
  other?: number
}

const showOther = computed(() => whereClause(['tag', 'date', 'region']) !== 'true')

function getQuery(select: string, arrayJoin: string, materialized: string, tagProcessor?: string, localizeTable?: keyof typeof localizationQueries) {
  // MV counts reward records; bulk rewards are aggregated, so only box denominators use recordBoxCount.
  let where: string | null = whereClause(['tag'])
  if (where === 'true') where = null

  const whereTag = selectedContainer.value.length == 0 ? '' : `containerTag in (${selectedContainer.value.map(x => `'${x}'`).join(', ')})`

  const whereWhereTag = whereTag ? `where ${whereTag} and isOpenSuccess` : 'where isOpenSuccess'
  const andWhereTag = whereTag ? `and ${whereTag} ` : ''

  const groupBy = 'title' + (select.includes('tag') ? ', tag' : '')


  const prefix = localizeTable ? 'select title, count, percent, total, other, locale as titleName from (' : ''
  const simplePrefix = localizeTable ? 'select title, count, percent, locale as titleName from (' : ''
  const postfix = localizeTable ? `) as M left any join
(${localeFor(localizeTable)}) as L using tag` : ''

  return where ? `
with
  (select sum(recordBoxCount) from Event_OnLootboxOpen where isOpenSuccess and ${where} ${andWhereTag}) as personalLootboxesCount,
  (select sum(recordBoxCount) from Event_OnLootboxOpen ${whereWhereTag}) as lootboxesCount
    ${prefix}
    select title,
  ${tagProcessor ? tagProcessor + ' as tag' : 'tag'},
playerCount as count,
  playerCount / personalLootboxesCount as percent,
  total as total,
  total / lootboxesCount as other
from
  (
    select ${select}, count() as playerCount
        from Event_OnLootboxOpen
        ${arrayJoin} and isOpenSuccess and ${where} ${andWhereTag}
        group by ${groupBy}
        having playerCount > 0
  ) as T

left join

  (
    select title, countMerge(count) as total
        from ${materialized}
        ${whereWhereTag}
        group by title
  ) as T2
using title
    order by title
    ${postfix}
` : `
with
(select sum(recordBoxCount) from Event_OnLootboxOpen ${whereWhereTag}) as lootboxesCount
    ${simplePrefix}
    select title,
  ${tagProcessor ? tagProcessor + ' as tag' : 'tag'},
countMerge(count) as count,
  count / lootboxesCount as percent
    from ${materialized}
    ${whereWhereTag}
    group by ${groupBy}
    order by title
    ${postfix}
`

}

function load(queryString: () => string) {
  return queryComputed<Stats>(queryString, queryOptions)
}

const lootboxesStats = load(() => getQuery(
  'concat(tag, \':\', count) as title, tag',
  'array join lootboxes.tag as tag, lootboxes.count as count where true',
  'lootbox_lootbox_mv',
  undefined,
  'Lootboxes'
))

const vehiclesStatsData = load(() => getQuery(
  'title',
  'array join arrayConcat(addedVehicles, compensatedVehicles.tag) as title where true',
  'lootbox_vehicle_mv',
  'title'
))

const vehiclesStats = computed(() => ({
  data: vehiclesStatsData.value.data.sort((a, b) => a.count - b.count),
  status: vehiclesStatsData.value.status as Status
}))

const mandarinStats = load(() => rewardQuery({
  select: 'title',
  arrayJoin: mandarinRewards,
  tagProcessor: 'title',
  where: whereClause(),
  comparisonWhere: showOther.value ? whereClause(['date', 'player']) : undefined,
}))

const toysStats = load(() => getQuery(
  'concat(tag, \'|\', toys.count) as title, tag',
  'array join toys.tag as tag, toys.count where tag != \'\'',
  'lootbox_toys_mv',
  'splitByChar(\'|\', tag)[1]',
  'Toys'
))

const goldStats = load(() => getQuery(
  '(gold - arraySum(compensatedVehicles.gold)) as title',
  'where title > 0',
  'lootbox_gold_mv',
  'title'
))

const crystalStats = load(() => getQuery(
  'crystal as title',
  'where title > 0',
  'lootbox_crystal_mv',
  'title'
))

const creditsStats = load(() => getQuery(
  'credits as title',
  'where credits > 0',
  'lootbox_credits_mv',
  'title'
))

const freeXpStats = load(() => getQuery(
  'freeXP as title',
  'where freeXP > 0',
  'lootbox_free_xp_mv',
  'title'
))

const premStats = load(() => getQuery(
  'premiumPlus as title',
  'where premiumPlus > 0',
  'lootbox_premium_mv',
  'title'
))

const customizationsStats = load(() => getQuery(
  'concat(customizations.type, \'|\', tag, \'|\', customizations.count) as title, tag',
  'array join customizations.type, customizations.tag as tag, customizations.count where true',
  'lootbox_customizations_mv',
  'splitByChar(\':\', tag)[2]',
  'Customizations'
))

const entitlementsStats = load(() => getQuery(
  'concat(tag, \':\', entitlements.count) AS title, tag',
  'array join entitlements.tag as tag, entitlements.count where true',
  'lootbox_entitlements_mv'
))

const currencyStats = load(() => getQuery(
  'concat(tag, \':\', currencies.amount) AS title, tag',
  'array join currencies.tag as tag, currencies.amount where true',
  'lootbox_currencies_mv'
))

const managementStats = load(() => getQuery(
  'concat(tag, \':\', count) as title, tag',
  `array join arrayConcat(array(slots, berths), equip.count) as count,
  arrayConcat(array('slots', 'berths'), equip.tag) as tag
     where count > 0`,
  'lootbox_equipment_mv'
))

const boostersStats = load(() => getQuery(
  'concat(tag, \':\', boosters.value, \':\', boosters.time, \':\', boosters.count) as title, tag',
  'array join boosters.tag as tag, boosters.value, boosters.time, boosters.count where true',
  'lootbox_boosters_mv'
))

const crewbooksStats = load(() => getQuery(
  'concat(tag, \':\', count) as title, tag',
  'array join crewBooks.tag as tag, crewBooks.count as count where true',
  'lootbox_crewbook_mv'
))

const itemsStats = load(() => getQuery(
  'concat(tag, \':\', itemCount) as title, tag',
  'array join items.tag as tag, items.count as itemCount where true',
  'lootbox_item_mv',
  undefined,
  'Artefacts'
))

const itemsStatsSorted = computed(() => {

  const data = itemsStats.value.data

  const sorted = data.sort((a: any, b: any) => {
    const aName = a.title.split(':')[0]
    const bName = b.title.split(':')[0]

    function compareBy(part: string) {
      if (aName.includes(part) && !bName.includes(part)) {
        return 1
      } else if (!aName.includes(part) && bName.includes(part)) {
        return -1
      }

      return null
    }

    const boosterCompare = compareBy('Booster')
    if (boosterCompare) return boosterCompare

    const modernizedCompare = compareBy('modernized')
    if (modernizedCompare) return modernizedCompare

    return aName.localeCompare(bName)
  })

  return {
    data: sorted,
    status: itemsStats.value.status as Status
  }

})


function customizationLocalizer(title: string, titleName?: LocalizedName) {
  const [type, tag, count] = title.split('|')

  const typeLocal = {
    'camouflage': 'Камуфляж',
    'projectionDecal': 'Декаль',
    'style': 'Стиль',
    'inscription': 'Надпись',
  }[type] || type


  const tagParts = tag.split('/')
  const tagLocal = tagParts[tagParts.length - 1].split('_').map(x => x[0].toUpperCase() + x.slice(1)).join(' ')

  return {
    prefix: `${typeLocal}: `,
    value: `${titleName ? getBestLocalization(titleName) : tagLocal} `,
    postfix: `(x${count})`
  }
}

function toysLocalizer(title: string, titleName?: LocalizedName) {
  const [tag, count] = title.split('|')
  return {
    value: titleName ? getBestLocalization(titleName) ?? title : title,
    postfix: `(x${count})`
  }
}

function tankTagLocalizer(tag: string) {
  return getTankName(tag)
}

function managementLocalizer(tag: string) {
  const [name, count] = tag.split(':')

  const localName = {
    'slots': 'Слоты',
    'berths': 'Койки',
    'demountKit': 'Демонтажный набор',
    'recertificationForm': 'Бланк переподготовки',
  }[name] || name

  return {
    value: localName,
    postfix: count != '1' ? `(x${count})` : undefined
  }
}

function currenciesLocalizer(tag: string) {
  const [name, count] = tag.split(':')

  const localName = {
    'goldenticket': 'Золотой билет',
    'nyractiv': 'Расчёска для Енота',
    'nyrfood': 'Яблоко для Енота',
    'nyrfun': 'Мячик для Енота'
  }[name] || name

  return {
    value: localName,
    postfix: `(x${count})`
  }
}

function entitlementsLocalizer(tag: string) {
  const [name, count] = tag.split(':')

  return {
    value: entitlementsName(name),
    postfix: `(x${count})`
  }
}

function boostersLocalizer(tag: string) {
  const [name, value, time, count] = tag.split(':')
  const localName = {
    booster_credits: 'Серебро',
    booster_xp: 'Опыт',
    booster_free_xp_and_crew_xp: 'Свободный и экипаж',
  }[name] || name

  const hours = Math.round(Number(time) / 3600 * 10) / 10

  return {
    value: `${localName} +${value}% ${hours} ч`,
    postfix: count != '1' ? `(x${count})` : undefined
  }
}

function crewbooksLocalizer(tag: string) {
  const [name, count] = tag.split(':')

  const postfix = parseInt(count) ? count != '1' ? `(x${count})` : undefined : `(${count})`

  return {
    value: `${crewBookName(name)} `,
    postfix
  }
}

function itemsLocalizer(tag: string, titleName?: LocalizedName) {
  const [name, count] = tag.split(':')


  let prefix = ''
  if (name.includes('BattleBooster')) {
    prefix = 'Инструкция:'
  }


  return {
    prefix: prefix,
    value: titleName ? getBestLocalization(titleName) ?? name : name,
    postfix: count != '1' ? `(x${count})` : undefined
  }
}

function lootboxLocalizer(tag: string, titleName?: LocalizedName) {
  const [name, count] = tag.split(':')
  return {
    value: titleName ? getBestLocalization(titleName) ?? name : name,
    postfix: count != '1' ? `(x${count})` : undefined
  }
}

</script>

<style lang="scss" scoped>
@use '/src/styles/mixins.scss' as *;

.lootbox-list {
  margin-bottom: 1em;
}

.settings-line {
  margin-bottom: 2em;

  label {
    margin-left: 0.2em;
  }
}

.order-small-2 {
  @include less-small {
    order: 2;
  }
}

.order-small-3 {
  @include less-small {
    order: 3;
  }
}
</style>
