<template>
  <section class="achievement-filters">
    <RegionSelector v-model="region" class="region-select" />
  </section>

  <AchievementHistory
    :kind
    :sources="comparison.sources.value"
    :filters
    :days
    v-model:metrics="metrics"
    v-model:step="step"
    v-model:average-window="averageWindow"
    v-model:annotations="annotations"
    @visibility-change="comparison.setDisabled"
    @remove="comparison.remove"
    @color-change="comparison.setColor"
    @clear="comparison.clear" />

  <AchievementTable
    :kind
    :vehicles="statistics.data"
    :tanks
    :status="statistics.status"
    :filters
    :days
    :compared-keys="comparison.comparedKeys.value"
    :comparison-count="comparison.sources.value.length"
    v-model:tank="tank"
    v-model:view="view"
    v-model:search="search"
    v-model:local-filters="localFilters"
    v-model:sort="sort"
    v-model:delta-period="deltaPeriod"
    v-model:sort-by-delta="sortByDelta"
    @compare="comparison.toggle"
    @compare-all="comparison.addMany"
    @retry="retry" />

  <section class="data-source">
    <h5>Источник данных</h5>
    <p>Планки загружаются из публичного API игры и не зависят от боёв с модом WotStat.
      В таблице показаны последние доступные значения для выбранного региона.</p>
    <p>Фильтры по числу боёв и игроков учитывают случайные бои в выбранном регионе за последние
      {{ achievementSampleDays }} полных дней. В выборку входят все участники боёв, где хотя бы один игрок
      использовал мод WotStat. Чтобы снять оба ограничения, выберите 0 в каждом фильтре.</p>
    <p>Дата на графике учитывает задержку в два дня между датой данных API и применением планок в игре.</p>
    <p>Прирост показывает изменение за день, неделю, месяц, три месяца, полгода или год.
      Месяцы и годы считаются по календарю. Если снимка за нужную дату нет, вместо прироста показан прочерк.</p>
  </section>
</template>

<script setup lang="ts">
import { setFeatureVisit } from '@/shared/uiKit/newFeatureBadge/newFeatureBadge'
import { useBackground } from '@/shared/uiKit/pageBackground/useBackground'
import RegionSelector from '@/shared/game/components/selectors/region/RegionSelector.vue'
import DarkPageBackground from '@/shared/ui/components/DarkPageBackground.vue'
import AchievementHistory from '../history/AchievementHistory.vue'
import AchievementTable from '../AchievementTable.vue'
import { achievementSampleDays, type AchievementKind } from '../utils/achievements'
import { useAchievementStatistics } from '../utils/useAchievementStatistics'
import { useAchievementQueryStorage } from './useAchievementQueryStorage'
import { useAchievementPageMeta } from './useAchievementPageMeta'

const props = defineProps<{ kind: AchievementKind }>()
setFeatureVisit(props.kind)

const {
  region, tank, localFilters, filters,
  view, search, sort, deltaPeriod, sortByDelta,
  comparison, metrics, step, averageWindow, annotations,
} = useAchievementQueryStorage(props.kind)
const { statistics, tanks, days, retry } = useAchievementStatistics(props.kind, region)

useAchievementPageMeta(props.kind, tanks, () => statistics.value.status)
useBackground(DarkPageBackground, { backgroundKey: 'services-vehicles' })
</script>

<style scoped lang="scss">
@use '../../shared/statisticsDataSource.scss';

.achievement-filters {
  margin: 12px 0 24px;
}

.region-select {
  min-height: 24px;

  @container content (max-width: 600px) {
    --option-button-flex: 1;
    --option-button-height: 25px;
  }
}
</style>
