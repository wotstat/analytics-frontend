<template>
  <MapFilters v-model="filters" />

  <MapComparison
    v-model:metric="comparison.metric.value"
    v-model:step="comparison.step.value"
    v-model:average-window="comparison.averageWindow.value"
    v-model:annotations="comparison.annotations.value"
    :sources="comparison.sources.value"
    :filters
    :min-battles="localFilters.minBattles"
    :before-day="beforeDay"
    @visibility-change="comparison.setDisabled"
    @remove="comparison.remove"
    @color-change="comparison.changeColor"
    @clear="comparison.clear" />

  <MapTable
    v-model:search="search"
    v-model:local-filters="localFilters"
    v-model:period="period"
    v-model:slots="slots"
    v-model:sort="sort"
    :filters
    :compared-tags="comparison.comparedTags.value"
    :comparison-count="comparison.sources.value.length"
    :before-day="beforeDay"
    @compare="comparison.toggle"
    @compare-all="comparison.addMany" />

  <section class="data-source">
    <h5>Источник данных</h5>
    <p>
      В статистику карт попадают бои, в которых хотя бы один игрок использовал мод WotStat.
      В этих боях учитываются результаты всех участников.
    </p>

    <h6>Показатели боя</h6>
    <p>
      Каждый бой на карте учитывается один раз, даже если его результаты прислали несколько игроков с модом.
      По этим боям считаются длительность, ничьи, победы захватом базы и баланс респов.
    </p>
    <p>
      При фильтре по технике достаточно одного подходящего танка в любой команде.
      Баланс респов показывает долю побед каждой стороны. Ничьи входят в общее число боёв.
    </p>

    <h6>Показатели игроков</h6>
    <p>
      Урон, содействие, фраги и время жизни считаются по отдельным участиям на технике, подходящей под фильтр.
      Например, если выбрать «ИС-7», средний урон на карте будет рассчитан только по результатам «ИС-7».
      Два «ИС-7» в одном бою дают два результата.
    </p>
    <p>Число игроков показывает, сколько разных игроков сыграло на подходящей технике.</p>
  </section>
</template>

<script setup lang="ts">
import { dateToDbDate } from '@/db'
import { useBackground } from '@/shared/uiKit/pageBackground/useBackground'
import DarkPageBackground from '@/shared/ui/components/DarkPageBackground.vue'
import MapComparison from './comparison/MapComparison.vue'
import { useMapComparison } from './comparison/useMapComparison'
import MapFilters from './filters/MapFilters.vue'
import { useMapQueryStorage } from './filters/useMapQueryStorage'
import MapTable from './table/MapTable.vue'
import { useMapsPageMeta } from './meta/useMapsPageMeta'

useBackground(DarkPageBackground, { backgroundKey: 'services-vehicles' })
useMapsPageMeta()

const { filters, localFilters, search, period, slots, sort } = useMapQueryStorage()
const beforeDay = dateToDbDate(new Date())
const comparison = useMapComparison(filters)
</script>

<style scoped lang="scss">
@use '../shared/statisticsDataSource.scss';
</style>
