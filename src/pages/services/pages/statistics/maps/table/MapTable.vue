<template>
  <section ref="table" class="map-table">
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
          :max-slots="columnLimit"
          :default-columns="defaultMapColumns"
          @update:open="releaseOnClose" />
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
        <span class="metric-value">
          <SpawnBalanceValue v-if="Array.isArray(value)"
            :first="value[0]"
            :second="value[1]" />
          <template v-else>{{ value ?? '—' }}</template>
        </span>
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
import { toggleTableSort } from '../../shared/table/utils/tableSorting'
import { useColumnSelectionHeight } from '../../shared/table/utils/useColumnSelectionHeight'
import DeltaIcon from '../metrics/delta.svg'
import MapColumnSelector from './settings/MapColumnSelector.vue'
import MapTimeSeries from '../history/MapTimeSeries.vue'
import type { MapFilters } from '../filters/mapFilters'
import { defaultMapColumns, mapMetricKey, mapMetricLabel, orderMapSlots, mapMetrics, mapMetricShortLabel, mapSlotFromKey, sameMapSlot, type MapMetricKey, type MapMetricSlot } from '../metrics/catalog/mapMetrics'
import { defaultMapTableFilters, type MapSortOrder, type MapTableFilters } from './mapTableSettings'
import { useMapTableStatistics } from './useMapTableStatistics'
import { formatMapTableValue, mapBattleCountKey, mapMetricNumericValue, mapTableRow, matchesMapRow, normalizeMapSort, sortMapRows, type MapRow } from './utils/mapTableRows'
import SpawnBalanceValue from '../metrics/SpawnBalanceValue.vue'
type MapSortKey = 'name' | MapMetricKey
type MapColumn = ComposableTableColumn<MapRow, MapSortKey | 'compare' | 'expand'> & {
  icon?: IconType, variant?: string, headingColor?: string, delta?: boolean, slot?: MapMetricSlot,
}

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
const { preserveHeight, releaseOnClose } = useColumnSelectionHeight(table)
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
  set: (value: MapMetricSlot[]) => {
    preserveHeight()
    selectedColumns.value = value
  },
})

const orderedSlots = computed(() => orderMapSlots(visibleColumns.value))
const selectedMetrics = computed(() => width.value > 0 ? orderedSlots.value : [])
const requestedMetrics = computed(() => {
  const metrics = new Map<string, MapMetricSlot>(selectedMetrics.value.map(slot => [mapMetricKey(slot), slot]))
  if (width.value === 0) return metrics
  const sortKeys = sortOrders.value.flatMap(({ key }) => key === 'name' ? [] : [key])
  if (sortKeys.length || localFilters.value.minBattles > 0) sortKeys.push(mapBattleCountKey)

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
      value: (row: MapRow) => formatMapTableValue(slot, metricResult(row, key)),
    }
  })

  return [
    ...(showCompare.value ? [rowColumns.compare] : []),
    ...(showExpand.value ? [rowColumns.expand] : []),
    { key: 'name', label: 'Название карты', icon: 'arena', width: nameWidth.value, align: 'left', sortable: true, interactive: true },
    ...metricColumns,
  ]
})

const maps = computed(() => mapStatistics.value.map(mapTableRow))
const filteredMaps = computed(() => maps.value.filter(row =>
  matchesMapRow(row, values.value, search.value, localFilters.value.minBattles)))

const valueBarStyle = useMetricValueBars<MapRow, MapColumn['key']>(
  filteredMaps, () => selectedMetrics.value.map(mapMetricKey), metricValue,
  { enabled: showValueBars, extendedPalette },
)

const rows = computed(() => sortMapRows(filteredMaps.value, values.value, sortOrders.value,
  pinCompared.value ? props.comparedTags : undefined))

function metricResult(row: MapRow, key: MapColumn['key']) {
  return values.value.get(key)?.get(row.tag)
}

function metricValue(row: MapRow, key: MapColumn['key']) {
  if (key === 'name' || key === 'compare' || key === 'expand') return null
  return mapMetricNumericValue(metricResult(row, key), key)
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
  const orders = normalizeMapSort(sortOrders.value, slots)
  if (orders !== sortOrders.value) sortOrders.value = orders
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
