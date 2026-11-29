<template>
  <section ref="table" class="map-table" :style="tableStyle">
    <div class="toolbar">
      <div class="toolbar-search">
        <SearchLine v-model="search" class="search" placeholder="Найти карту" />
        <TableFiltersPopover
          :active-count="activeFilterCount"
          @reset="localFilters = { ...defaultMapTableFilters }">
          <template #default="{ isModal }">
            <section class="panel-section">
              <OnlyActualOption
                :model-value="localFilters.onlyActual"
                :is-modal="isModal"
                @update:model-value="localFilters = { ...localFilters, onlyActual: $event }" />
            </section>
            <TableThresholdFilter
              :model-value="localFilters.minBattles"
              :thresholds="battleThresholds"
              :is-modal="isModal"
              label="Боёв больше"
              @update:model-value="localFilters = { ...localFilters, minBattles: $event }" />
          </template>
        </TableFiltersPopover>
      </div>
      <div class="toolbar-actions">
        <MapColumnSelector
          v-model="visibleColumns"
          v-model:open="columnsOpen"
          :max-slots="columnLimit"
          :default-columns="defaultMapColumns" />
        <TableSettings v-model="period">
          <template #appearance>
            <label class="option">
              <input v-model="showMinimapBases" type="checkbox">
              Отображать базы на миникартах
            </label>
          </template>
        </TableSettings>
      </div>
    </div>

    <ComposableTable
      v-model:expanded-rows="expandedRows"
      class="map-stats"
      :columns
      :rows="status === success ? rows : []"
      :row-key="row => row.tag"
      :expand-on-row-click="visibleColumns.length === 0"
      :sort="sortOrders"
      :loading="status === loading"
      :cell-class="cellClass"
      @sort="onSort"
      @cell-click="onCellClick">
      <template #header-compare>
        <BulkCompareButton
          :candidates="comparisonCandidates"
          :comparison-count
          :filters
          :disabled="status !== success"
          @compare="emit('compareAll', $event)" />
      </template>

      <template #header="{ column }">
        <Icon v-if="column.icon" :icon="column.icon" class="column-icon" />
        <span v-if="column.delta || column.variant" class="metric-variant">
          <DeltaIcon v-if="column.delta" width="12" height="12" />
          <span v-if="column.variant" :style="{ color: column.headingColor }">{{ column.variant }}</span>
        </span>
      </template>

      <template #cell-compare="{ row }">
        <CompareButton :compared="comparedTags.has(row.tag)" @click.stop="emit('compare', row.tag)" />
      </template>

      <template #cell-expand="{ expanded }">
        <DropdownArrow class="arrow" :expanded horizontal angle="large" />
      </template>

      <template #expanded="{ row }">
        <MapTimeSeries
          v-model:slot="activeSlot"
          v-model:step="historyStep"
          v-model:average-window="averageWindow"
          :filters
          :min-battles="localFilters.minBattles"
          :before-day="beforeDay"
          :arena-tag="row.tag"
          :game="row.game"
          :gameplay="row.gameplay"
          :name="row.name">
          <template v-if="!showCompare" #header-before>
            <CompareButton
              class="history-compare"
              :compared="comparedTags.has(row.tag)"
              @click.stop="emit('compare', row.tag)" />
          </template>
        </MapTimeSeries>
      </template>

      <template #cell-name="{ row }">
        <div class="map-name">
          <MinimapTooltip
            class="minimap"
            :tag="row.tag"
            :game="row.game"
            :gameplay="row.gameplay"
            two-team-markers-only>
            <template #default="{ showBases }">
              <Minimap
                :tag="row.tag"
                :game="row.game"
                :gameplay="row.gameplay"
                :show-bases="showBases && showMinimapBases"
                :show-poi="false"
                loading="lazy" />
            </template>
          </MinimapTooltip>
          <HighlightString :text="highlight(row.name, search)" class="label" />
          <span v-if="!row.isActual" class="postfix">{{ formatStatisticsDay(row.day) }}</span>
        </div>
      </template>

      <template #cell="{ row, column, value }">
        <span v-if="showValueBars && Number.isFinite(metricValue(row, column.key))"
          class="value-bar"
          :style="valueBarStyle(row, column.key)"></span>
        <span v-if="column.slot?.metric === 'spawnBalance' && Array.isArray(value)"
          class="metric-value balance-value">
          <span>{{ value[0] }}</span>
          <span class="versus">VS</span>
          <span>{{ value[1] }}</span>
        </span>
        <span v-else class="metric-value">{{ value ?? '—' }}</span>
      </template>

      <template #loading>
        <TableState :status message="Загрузка статистики карт…" :progress />
      </template>

      <template #empty>
        <TableState
          :status
          :message="isErrorStatus(status) ? 'Не удалось загрузить статистику карт' : emptyMessage"
          :retry />
      </template>
    </ComposableTable>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useElementSize, useLocalStorage } from '@vueuse/core'
import { isErrorStatus, loading, success } from '@/db'
import Icon from '@/shared/game/components/efficiencyIcon/Icon.vue'
import type { IconType } from '@/shared/game/components/efficiencyIcon/utils'
import Minimap from '@/shared/game/components/minimap/Minimap.vue'
import MinimapTooltip from '@/shared/game/components/minimap/MinimapTooltip.vue'
import SearchLine from '@/shared/game/components/selectors/components/searchLine/SearchLine.vue'
import { regionToGame, type GameVendor } from '@/shared/game/domain/wot'
import { getArenaName } from '@/shared/i18n/i18n'
import ComposableTable from '@/shared/ui/composableTable/ComposableTable.vue'
import type { ComposableTableCellEvent, ComposableTableColumn } from '@/shared/ui/composableTable/types'
import DropdownArrow from '@/shared/uiKit/dropdown/DropdownArrow.vue'
import HighlightString from '@/shared/uiKit/highlightString/HighlightString.vue'
import { highlight } from '@/shared/uiKit/highlightString/highlightUtils'
import { useMetricRowExpansion } from '../../shared/table/utils/useMetricRowExpansion'
import { useMetricValueBars } from '../../shared/table/utils/useMetricValueBars'
import type { HistoryAverageWindow, HistoryStep } from '../../shared/history/period/historyStep'
import { formatStatisticsDay } from '../../shared/history/tooltip/utils/formatHistoryPeriod'
import CompareButton from '../../shared/table/comparison/CompareButton.vue'
import BulkCompareButton from '../../shared/table/comparison/BulkCompareButton.vue'
import OnlyActualOption from '../../shared/table/filters/OnlyActualOption.vue'
import TableFiltersPopover from '../../shared/table/filters/TableFiltersPopover.vue'
import TableThresholdFilter from '../../shared/table/filters/TableThresholdFilter.vue'
import { battleThresholds } from '../../shared/table/filters/battleThresholds'
import type { TableStatisticsPeriod } from '../../shared/table/statisticsPeriods'
import TableSettings from '../../shared/table/TableSettings.vue'
import TableState from '../../shared/table/TableState.vue'
import { useTablePreferences } from '../../shared/table/useTablePreferences'
import { COMPARE_MIN_TABLE_WIDTH, EXPAND_MIN_TABLE_WIDTH, rowColumns } from '../../shared/table/utils/rowColumns'
import { compareNullableNumbers, toggleTableSort } from '../../shared/table/utils/tableSorting'
import { useColumnSelectionHeight } from '../../shared/table/utils/useColumnSelectionHeight'
import DeltaIcon from '../metrics/delta.svg'
import MapColumnSelector from './settings/MapColumnSelector.vue'
import MapTimeSeries from '../history/MapTimeSeries.vue'
import type { MapFilters } from '../filters/mapFilters'
import { defaultMapColumns, mapMetricKey, mapMetricLabel, mapMetricOrder, mapMetrics, mapMetricShortLabel, mapSlotFromKey, sameMapSlot, type MapMetricKey, type MapMetricSlot } from '../metrics/catalog/mapMetrics'
import { formatMapMetricValue, formatMapWinRate, spawnBalanceDifference } from '../metrics/formatMapMetricValue'
import { defaultMapTableFilters, mapDefaultSort, type MapSortOrder, type MapTableFilters } from './mapTableSettings'
import { useMapTableStatistics } from './useMapTableStatistics'

type MapRow = { tag: string, name: string, game: GameVendor, gameplay: string, day: string, isActual: boolean }
type MapSortKey = 'name' | MapMetricKey
type MapColumn = ComposableTableColumn<MapRow, MapSortKey | 'compare' | 'expand'> & {
  icon?: IconType, variant?: string, headingColor?: string, delta?: boolean, slot?: MapMetricSlot,
}

const battleCountKey = 'battles:value' satisfies MapMetricKey

const props = defineProps<{ filters: MapFilters, comparedTags: ReadonlySet<string>, comparisonCount: number, beforeDay: string }>()
const emit = defineEmits<{ compare: [tag: string], compareAll: [tags: readonly string[]] }>()
const period = defineModel<TableStatisticsPeriod>('period', { required: true })
const search = defineModel<string>('search', { required: true })
const localFilters = defineModel<MapTableFilters>('localFilters', { required: true })
const activeFilterCount = computed(() =>
  Number(localFilters.value.onlyActual !== defaultMapTableFilters.onlyActual)
  + Number(localFilters.value.minBattles !== defaultMapTableFilters.minBattles))
const selectedColumns = defineModel<MapMetricSlot[]>('slots', { required: true })
const sortOrders = defineModel<MapSortOrder[]>('sort', { required: true })
const emptyMessage = computed(() => search.value.trim() ? 'Карты не найдены' : 'По выбранным фильтрам пока нет данных')
const { showValueBars, extendedPalette, pinCompared } = useTablePreferences()
const showMinimapBases = useLocalStorage('maps-table-show-minimap-bases', true)

const table = useTemplateRef<HTMLElement>('table')
const { width } = useElementSize(table)
const columnsOpen = ref(false)
const tableStyle = useColumnSelectionHeight(table, columnsOpen)
const showCompare = computed(() => width.value >= COMPARE_MIN_TABLE_WIDTH)
const showExpand = computed(() => width.value >= EXPAND_MIN_TABLE_WIDTH)
const nameWidth = computed(() => Math.min(210, Math.max(140, width.value * 0.25)))
const columnLimit = computed(() => {
  const expandWidth = showExpand.value ? rowColumns.expand.width : 0
  const compareWidth = showCompare.value ? rowColumns.compare.width : 0
  const fitted = Math.floor((width.value - nameWidth.value - compareWidth - expandWidth) / 75)
  return Math.min(8, Math.max(1, fitted))
})

const activeSlot = ref<MapMetricSlot>(selectedColumns.value[0] ?? defaultMapColumns[0])
const historyStep = ref<HistoryStep>('day')
const averageWindow = ref<HistoryAverageWindow>(null)
const { expandedRows, expansionCellClass, toggleRow } = useMetricRowExpansion(activeSlot, sameMapSlot)
const visibleColumns = computed({
  get: () => selectedColumns.value.slice(0, columnLimit.value),
  set: (value: MapMetricSlot[]) => selectedColumns.value = value,
})

const orderedSlots = computed(() => mapMetricOrder.flatMap(metric => {
  const slots = visibleColumns.value.filter(slot => slot.metric === metric)
  const aggregations = new Set(slots.map(slot => slot.aggregation))
  return [...aggregations].flatMap(aggregation => slots
    .filter(slot => slot.aggregation === aggregation)
    .sort((left, right) => Number(left.delta === true) - Number(right.delta === true)))
}))
const selectedMetrics = computed(() => width.value > 0 ? orderedSlots.value : [])
const requestedMetrics = computed(() => {
  const metrics = new Map<string, MapMetricSlot>(selectedMetrics.value.map(slot => [mapMetricKey(slot), slot]))
  if (width.value === 0) return metrics
  const sortKeys = sortOrders.value.flatMap(({ key }) => key === 'name' ? [] : [key])
  if (sortKeys.length || localFilters.value.minBattles > 0) sortKeys.push(battleCountKey)

  for (const key of sortKeys) {
    if (metrics.has(key)) continue
    metrics.set(key, mapSlotFromKey(key))
  }
  return metrics
})
const { rows: mapStatistics, values, status, progress, retry } = useMapTableStatistics(() => ({
  filters: props.filters,
  days: period.value,
  onlyActual: localFilters.value.onlyActual,
  beforeDay: props.beforeDay,
  columns: [...requestedMetrics.value.values()],
}))

const columns = computed<MapColumn[]>(() => {
  const metricColumns = selectedMetrics.value.map(slot => {
    const key = mapMetricKey(slot)
    const { delta } = slot
    const { icon, headingLabel, headingColor } = mapMetrics[slot.metric]
    return {
      key,
      label: mapMetricLabel(slot),
      icon,
      variant: mapMetricShortLabel(slot) || headingLabel,
      headingColor,
      delta,
      slot,
      minWidth: slot.metric === 'spawnBalance' && !delta ? 108 : undefined,
      sortable: true,
      interactive: true,
      value: (row: MapRow) => {
        if (delta) return formatMapMetricValue(slot, metricValue(row, key))
        const result = metricResult(row, key)
        if (result?.value != null && result.team2WinRate != null)
          return [formatMapWinRate(result.value), formatMapWinRate(result.team2WinRate)]
        return formatMapMetricValue(slot, result?.value)
      },
    }
  })

  return [
    ...(showCompare.value ? [rowColumns.compare] : []),
    ...(showExpand.value ? [rowColumns.expand] : []),
    { key: 'name', label: 'Название карты', icon: 'arena', width: nameWidth.value, align: 'left', sortable: true, interactive: true },
    ...metricColumns,
  ]
})

const maps = computed<MapRow[]>(() => mapStatistics.value.map(({ arenaTag, region, gameplay, day, isActual }) => ({
  tag: arenaTag,
  name: getArenaName(arenaTag),
  game: regionToGame(region),
  gameplay,
  day,
  isActual,
})))

const filteredMaps = computed(() => {
  const { minBattles } = localFilters.value
  const eligible = minBattles === 0 ? maps.value
    : maps.value.filter(row => (metricResult(row, battleCountKey)?.value ?? 0) > minBattles)
  const query = search.value.trim()
  if (!query) return eligible
  const tagQuery = query.toLowerCase()
  return eligible.filter(row => highlight(row.name, query).highlight.length || row.tag.toLowerCase().includes(tagQuery))
})

const valueBarStyle = useMetricValueBars<MapRow, MapColumn['key']>(
  filteredMaps, () => selectedMetrics.value.map(mapMetricKey), metricValue,
  { enabled: showValueBars, extendedPalette },
)

const rows = computed(() => {
  const orders = sortOrders.value
  const battles = orders.some(({ key }) => key !== 'name') ? values.value.get(battleCountKey) : undefined

  return [...filteredMaps.value].sort((left, right) => {
    if (pinCompared.value) {
      const pinned = Number(props.comparedTags.has(right.tag)) - Number(props.comparedTags.has(left.tag))
      if (pinned) return pinned
    }

    for (const { key, ascending } of orders) {
      if (key === 'name') {
        const order = left.name.localeCompare(right.name, 'ru')
        if (order) return ascending ? order : -order
        continue
      }

      const order = compareNullableNumbers(metricValue(left, key), metricValue(right, key), ascending)
      if (order) return order
    }

    const byBattles = compareNullableNumbers(battles?.get(left.tag)?.value ?? null, battles?.get(right.tag)?.value ?? null, false)
    return byBattles || left.tag.localeCompare(right.tag)
  })
})

function metricResult(row: MapRow, key: MapColumn['key']) {
  return values.value.get(key)?.get(row.tag)
}

function metricValue(row: MapRow, key: MapColumn['key']) {
  const result = metricResult(row, key)
  if (result?.value == null) return null
  const metric = requestedMetrics.value.get(key)
  if (metric?.metric === 'spawnBalance') return spawnBalanceDifference(result.value, result.team2WinRate)
  return metric?.delta ? Math.abs(result.value) : result.value
}

const comparisonCandidates = computed(() => rows.value.filter(row => !props.comparedTags.has(row.tag)).map(row => row.tag))

function onSort(key: MapColumn['key'], event: MouseEvent) {
  if (key === 'compare' || key === 'expand') return
  sortOrders.value = toggleTableSort(sortOrders.value, key, key === 'name', event.altKey)
}

function cellClass(row: MapRow, column: MapColumn) {
  if (column.key === 'compare') return
  return expansionCellClass(row.tag, column.slot)
}

function onCellClick({ rowKey, column }: ComposableTableCellEvent<MapRow, MapColumn>) {
  if (column.key === 'compare') return
  toggleRow(rowKey, column.slot)
}

watch([selectedColumns, sortOrders], ([slots]) => {
  const keys = new Set(slots.map(mapMetricKey))
  const orders = sortOrders.value.filter(({ key }) => key === 'name' || keys.has(key))
  if (orders.length && orders.length === sortOrders.value.length) return
  sortOrders.value = orders.length ? orders : [mapDefaultSort]
}, { immediate: true })

watch(visibleColumns, slots => {
  if (slots.some(slot => sameMapSlot(slot, activeSlot.value))) return
  activeSlot.value = slots.find(slot => slot.metric === activeSlot.value.metric) ?? slots[0] ?? defaultMapColumns[0]
})
</script>

<style scoped lang="scss">
@use '../../shared/table/utils/metricTableRows.scss' as *;
@use '../../shared/table/utils/metricValueBars.scss' as *;

.map-table {
  @include metric-value-bars(5px);

  min-width: 0;
  font-size: 14px;

  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;

    .toolbar-search,
    .toolbar-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .toolbar-search .search {
      width: 240px;
    }

    .toolbar-actions {
      margin-left: auto;
    }

    @container content (max-width: 420px) {

      .toolbar-search,
      .toolbar-actions {
        flex-basis: 100%;
      }

      .toolbar-search .search {
        flex: 1;
      }

      .toolbar-actions :deep(.column-trigger) {
        flex: 1;
      }
    }
  }

  .map-stats {
    --composable-table-cell-padding: 0 3px;

    @include metric-table-rows;
  }

  @include history-compare-button;

  .balance-value {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 4px;
    font-variant-numeric: tabular-nums;

    .versus {
      color: rgba(255, 255, 255, 0.45);
      font-size: 10px;
      font-weight: 600;
    }
  }

  .column-icon {
    display: block;
    width: 40px;
    height: 40px;
  }

  .metric-variant {
    position: absolute;
    display: flex;
    align-items: center;
    right: 3px;
    bottom: 9px;
    padding: 1px 4px;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.1;
    white-space: nowrap;
  }

  .map-name {
    display: flex;
    align-items: center;
    gap: 10px;

    .minimap {
      --minimap-scale: 1.25;
      flex: none;
      width: 36px;
      height: 36px;
      border-radius: 4px;
      overflow: hidden;
    }

    .postfix {
      flex: none;
      margin-left: auto;
      color: rgba(255, 255, 255, 0.4);
      font-size: 12px;
      font-weight: normal;
    }

    .label {
      overflow: hidden;
      margin: 0;
      text-overflow: ellipsis;
      white-space: nowrap;

      :deep(.highlight) {
        color: var(--blue-thin-color);
      }
    }
  }
}
</style>
