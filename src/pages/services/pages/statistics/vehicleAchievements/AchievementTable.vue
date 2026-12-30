<template>
  <section
    ref="table"
    class="achievement-table"
    :class="[kind, {
      intervals,
      'stacked-deltas': stackedDeltas,
      'compact-toolbar': compactToolbar,
      'compact-plot': compactPlot,
    }]">
    <div class="toolbar">
      <SearchLine
        v-model="search"
        class="search"
        placeholder="Найти танк" />
      <VehicleListFilters
        v-model="localFilters"
        grouping="tanks"
        :available-nations="availableNations" />
      <SegmentedControl
        v-model="view"
        :options="achievementViews"
        class="view">
        <template #default="{ option }">{{ achievementViewLabels[option] }}</template>
      </SegmentedControl>
      <div class="settings">
        <label v-if="deltaPeriod !== 'none'" class="delta-sort">
          <input v-model="sortByDelta" type="checkbox">
          {{ compactToolbar ? 'По приросту' : 'Сортировать по приросту' }}
        </label>
        <OptionsSelect
          v-model="deltaPeriod"
          :options="displayedDeltaOptions"
          :align="'right'"
          class="delta-period" />
        <TableSettings :hide-appearance="intervals && !compactToolbar" />
      </div>
    </div>

    <ComposableTable
      :expanded-rows="visibleExpandedRows"
      class="achievement-stats"
      :columns
      :heading-tooltip-group="achievementTooltipGroup"
      :rows="status === success ? displayedVehicles : []"
      :row-key="tankSlug"
      :sort="sorting.sortOrders.value"
      :loading="status === loading"
      @update:expanded-rows="setExpandedRows"
      @sort="onSort"
      @cell-click="onCellClick">
      <template #header-compare>
        <BulkCompareButton
          :candidates="comparisonCandidates"
          :comparison-count
          :filters
          :lines-per-candidate="definition.slots.length"
          :disabled="status !== success"
          tooltip="Добавить все танки к сравнению"
          :tooltip-group="achievementTooltipGroup"
          @compare="emit('compareAll', $event)" />
      </template>
      <template #header-expand><span></span></template>
      <template #header-tankLevel><span>Ур.</span></template>
      <template #header-tankType>
        <VehicleType type="any" class="type-heading" />
      </template>
      <template #header-name>
        <Icon icon="tank" class="heading-icon" />
      </template>
      <template #header-intervals>
        <div class="interval-heading">
          <div class="interval-sort">
            <ComposableTableHeading v-for="metric in slots"
              :key="metric"
              class="interval-option"
              :class="{ selected: metric === activeMetric }"
              :tooltip="achievementTooltip(metric)"
              :tooltip-group="achievementTooltipGroup"
              :position="sort.findIndex(order => order.key === metric) + 1"
              :ascending="sort.find(order => order.key === metric)?.ascending"
              sortable
              @click.stop="onSort(metric, $event)">
              <Icon :icon="availableSlots[metric].icon" />
            </ComposableTableHeading>
          </div>
          <div ref="axis" class="axis">
            <span v-for="tick in scale.ticks"
              :key="tick"
              :style="{ left: scale.position(tick) + 'px' }">
              {{ spaceProcessor(tick) }}
            </span>
          </div>
        </div>
      </template>
      <template #header="{ column }">
        <Icon v-if="column.metric"
          :icon="availableSlots[column.metric].icon"
          class="heading-icon metric-icon" />
      </template>

      <template #cell-compare="{ row }">
        <CompareButton
          :compared="isCompared(row)"
          @click.stop="emit('compare', row, selectionFor(row))" />
      </template>
      <template #cell-expand="{ expanded }">
        <DropdownArrow
          class="arrow"
          :expanded
          horizontal
          angle="large" />
      </template>
      <template #cell-tankLevel="{ row }">
        {{ row.tankLevel === null ? '—' : romanNumberProcessor(row.tankLevel) }}
      </template>
      <template #cell-tankType="{ row }">
        <VehicleType :type="tankType(row.tankType)" class="vehicle-type" />
      </template>
      <template #cell-name="{ row }">
        <a
          class="tank-link"
          :href="achievementPath(kind, row.region, tankSlug(row))"
          @click="onLinkClick">
          <VehicleNameCell
            :vehicle="row"
            :search
            :show-image="showImage" />
        </a>
      </template>
      <template #cell-intervals="{ row }">
        <AchievementInterval
          :row
          :metrics="intervalMetrics"
          :scale
          :compact="compactPlot"
          :active-metric
          :delta-period
          :previous-value="previousValue(row)" />
      </template>
      <template #cell="{ row, column, value }">
        <span v-if="showValueBars && column.metric && Number.isFinite(row[column.metric])"
          class="value-bar"
          :style="valueBarStyle(row, column.metric)"></span>
        <span
          class="metric-content"
          :class="{ 'with-bar': showValueBars }"
          data-nosnippet>
          <span class="metric-value">{{ value ?? '—' }}</span>
          <AchievementDelta v-if="column.metric && deltaPeriod !== 'none'"
            class="metric-delta"
            :value="achievementDelta(row, column.metric, deltaPeriod)">
            <template #empty="{ value }">
              <span v-tooltip="value === null ? 'Нет данных за дату сравнения' : 'Без изменений'">–</span>
            </template>
          </AchievementDelta>
        </span>
      </template>

      <template #expanded="{ row }">
        <AchievementHistory
          :kind
          :sources="[historySource(row)]"
          :filters
          :days
          compact
          v-model:step="historyStep"
          v-model:average-window="averageWindow">
          <template v-if="!showCompare" #actions>
            <CompareButton
              class="history-compare"
              :compared="isCompared(row)"
              @click.stop="emit('compare', row, selectionFor(row))" />
          </template>
        </AchievementHistory>
      </template>

      <template #loading>
        <TableState :status message="Загрузка планок техники…" />
      </template>
      <template #empty>
        <TableState
          :status
          :message="emptyMessage"
          :retry="() => emit('retry')" />
      </template>
      <template #footer>
        <button v-if="status === success && displayedVehicles.length < orderedVehicles.length"
          class="show-more text-button"
          @click="displayLimit += PAGE_SIZE">
          Показать ещё {{ Math.min(PAGE_SIZE, orderedVehicles.length - displayLimit) }}
        </button>
      </template>
    </ComposableTable>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import { isErrorStatus, loading, success, type Status } from '@/db'
import Icon from '@/shared/game/components/efficiencyIcon/Icon.vue'
import VehicleType from '@/shared/game/components/vehicles/vehicleType/VehicleType.vue'
import { isVehicleType } from '@/shared/game/components/vehicles/vehicleType/vehicleTypeToImage'
import { mtNations, wotNations, type Nation } from '@/shared/game/domain/vehicles/nations'
import { regionToGame } from '@/shared/game/domain/wot'
import SearchLine from '@/shared/game/components/selectors/components/searchLine/SearchLine.vue'
import ComposableTable from '@/shared/ui/composableTable/ComposableTable.vue'
import ComposableTableHeading from '@/shared/ui/composableTable/ComposableTableHeading.vue'
import type { ComposableTableCellEvent, ComposableTableColumn, ComposableTableKey } from '@/shared/ui/composableTable/types'
import DropdownArrow from '@/shared/uiKit/dropdown/DropdownArrow.vue'
import SegmentedControl from '@/shared/uiKit/selection/SegmentedControl.vue'
import OptionsSelect from '@/shared/ui/optionsSelect/OptionsSelect.vue'
import { romanNumberProcessor } from '@/shared/utils/processors/processors'
import { spaceProcessor } from '@/shared/utils/processors/useSpaceProcessor'
import type { VehicleFilters } from '../vehicles/filters/types'
import type { VehicleStatisticsRow } from '../vehicles/shared/types'
import { vehicleHistorySelection, type VehicleSelection } from '../vehicles/shared/vehicleGrouping'
import { vehicleName } from '../vehicles/shared/vehicleName'
import type { LocalVehicleFilters } from '../vehicles/table/filters/localFilters'
import VehicleListFilters from '../vehicles/table/filters/VehicleListFilters.vue'
import CompareButton from '../shared/table/comparison/CompareButton.vue'
import BulkCompareButton from '../shared/table/comparison/BulkCompareButton.vue'
import VehicleNameCell from '../vehicles/table/VehicleNameCell.vue'
import TableSettings from '../shared/table/TableSettings.vue'
import { useMetricValueBars } from '../shared/table/utils/useMetricValueBars'
import TableState from '../shared/table/TableState.vue'
import { useTablePreferences } from '../shared/table/useTablePreferences'
import { vehicleColumns, vehicleNameColumn } from '../vehicles/table/utils/columns'
import { COMPARE_MIN_TABLE_WIDTH, EXPAND_MIN_TABLE_WIDTH } from '../shared/table/utils/rowColumns'
import type { SortKey, SortOrder } from '../vehicles/table/utils/useVehicleSorting'
import { availableSlots, formatSlotValue, type Slot } from '../vehicles/metrics/catalog/vehicleMetrics'
import type { ComparisonCandidate, ComparisonSource } from '../vehicles/comparison/types'
import { comparisonRowKey } from '../vehicles/comparison/utils/comparisonRowKey'
import type { HistoryStep, HistoryAverageWindow } from '../shared/history/period/historyStep'
import AchievementHistory from './history/AchievementHistory.vue'
import AchievementDelta from './AchievementDelta.vue'
import AchievementInterval from './intervals/AchievementInterval.vue'
import { intervalScale } from './utils/intervalScale'
import { achievementTooltip, achievementTooltipGroup } from './utils/achievementSeries'
import { pinAchievementTank, useAchievementTableRows } from './utils/useAchievementTableRows'
import { achievementPath, type AchievementTankIndex } from './utils/achievementLinks'
import type { AchievementDays } from './utils/achievementDays'
import { deltaOptions } from './utils/achievementDeltaOptions'
import {
  achievementDelta, achievements, achievementViewLabels, achievementViews,
  type AchievementKind, type AchievementDeltaSelection, type AchievementStatisticsRow, type AchievementView,
} from './utils/achievements'

const props = defineProps<{
  kind: AchievementKind
  vehicles: AchievementStatisticsRow[]
  tanks: AchievementTankIndex
  status: Status
  filters: VehicleFilters
  days: AchievementDays | undefined
  comparedKeys: string[]
  comparisonCount: number
}>()
const emit = defineEmits<{
  compare: [vehicle: VehicleStatisticsRow, selection: VehicleSelection]
  compareAll: [candidates: readonly ComparisonCandidate[]]
  retry: []
}>()
const tank = defineModel<string>('tank', { required: true })
const view = defineModel<AchievementView>('view', { required: true })
const search = defineModel<string>('search', { required: true })
const localFilters = defineModel<LocalVehicleFilters>('localFilters', { required: true })
const sort = defineModel<SortOrder[]>('sort', { required: true })
const deltaPeriod = defineModel<AchievementDeltaSelection>('deltaPeriod', { required: true })
const sortByDelta = defineModel<boolean>('sortByDelta', { required: true })

const compactDeltaLabels: Record<AchievementDeltaSelection, string> = {
  none: 'Без прироста',
  day: 'Прирост: день',
  week: 'Прирост: неделя',
  month: 'Прирост: месяц',
  quarter: 'Прирост: 3 мес.',
  'half-year': 'Прирост: 6 мес.',
  year: 'Прирост: год',
}

const PAGE_SIZE = 50
const displayLimit = ref(PAGE_SIZE)
const historyStep = ref<HistoryStep>('day')
const averageWindow = ref<HistoryAverageWindow>(null)

const expandedRows = ref<ComposableTableKey[]>([])
const hasComparison = computed(() => props.comparisonCount > 0)
const pinnedSlug = ref('')
const pinnedTag = computed(() => props.tanks.bySlug.get(pinnedSlug.value))
let scrollPending = false

const { showValueBars: valueBarsEnabled, extendedPalette, pinCompared } = useTablePreferences()
const intervals = computed(() => view.value === 'intervals')
const showValueBars = computed(() => !intervals.value && valueBarsEnabled.value)

const definition = computed(() => achievements[props.kind])
const {
  rows, slots, sorting, activeMetric, intervalMetrics, previousValue,
} = useAchievementTableRows(props.kind, () => props.vehicles, sort, () => ({
  ...localFilters.value,
  search: search.value,
  deltaPeriod: deltaPeriod.value,
  sortByDelta: sortByDelta.value,
}))

const availableNations = computed<readonly Nation[]>(() => {
  const game = regionToGame(props.filters.regions[0])
  return game === 'mt' ? mtNations : wotNations
})

const { width: axisWidth } = useElementSize(useTemplateRef<HTMLElement>('axis'))
const table = useTemplateRef<HTMLElement>('table')
const { width } = useElementSize(table)
const compactToolbar = computed(() => width.value < 700)
const compactPlot = computed(() => intervals.value && compactToolbar.value)
const displayedDeltaOptions = computed(() => {
  if (!compactToolbar.value) return deltaOptions
  return deltaOptions.map(option => ({ ...option, selectedLabel: compactDeltaLabels[option.value] }))
})

const stackedDeltas = computed(() => intervals.value || width.value < 900)
const showExpand = computed(() => width.value >= EXPAND_MIN_TABLE_WIDTH)
const showCompare = computed(() => width.value >= COMPARE_MIN_TABLE_WIDTH)
const showMetadata = computed(() => width.value >= 700)
const showImage = computed(() => !compactPlot.value && width.value >= 560)
const metricMinWidth = computed(() => {
  if (deltaPeriod.value === 'none') return showValueBars.value ? 62 : 46
  if (!stackedDeltas.value) return 110
  if (showValueBars.value) return 62
  return width.value < 360 ? 46 : 54
})

type ColumnKey = SortKey | 'compare' | 'expand' | 'intervals'
type AchievementColumn = ComposableTableColumn<AchievementStatisticsRow, ColumnKey> & { metric?: Slot }

const columns = computed<AchievementColumn[]>(() => {
  const columns: AchievementColumn[] = []
  if (showCompare.value) columns.push(vehicleColumns.compare)
  if (showExpand.value) columns.push(vehicleColumns.expand)
  if (showMetadata.value) columns.push(vehicleColumns.tankLevel, vehicleColumns.tankType)

  const name: AchievementColumn = { ...vehicleNameColumn(width.value), interactive: false }
  if (width.value < 440) name.width = Math.max(100, width.value * 0.28)
  columns.push(name)

  if (intervals.value) columns.push({ key: 'intervals', interactive: true, overflow: 'visible' })
  if (compactPlot.value) return columns

  const metrics = intervals.value ? [activeMetric.value] : slots
  const size = intervals.value ? { width: 76 } : { minWidth: metricMinWidth.value }
  for (const metric of metrics) {
    columns.push({
      key: metric,
      metric,
      label: availableSlots[metric].label,
      headingTooltip: achievementTooltip(metric),
      ...size,
      sortable: true,
      interactive: true,
      value: vehicle => formatSlotValue(metric, vehicle[metric]),
    })
  }

  return columns
})

const filteredVehicles = computed(() => {
  const vehicles = rows.value
  if (!pinCompared.value) return vehicles

  const compared: AchievementStatisticsRow[] = []
  const remaining: AchievementStatisticsRow[] = []
  for (const vehicle of vehicles) {
    if (isCompared(vehicle)) compared.push(vehicle)
    else remaining.push(vehicle)
  }
  return [...compared, ...remaining]
})

const orderedVehicles = computed(() => pinAchievementTank(filteredVehicles.value, props.vehicles, pinnedTag.value))
const displayedVehicles = computed(() => orderedVehicles.value.slice(0, displayLimit.value))

// ComposableTable сбрасывает раскрытие отсутствующих строк, а танк из ссылки может быть на следующей странице.
const visibleExpandedRows = computed(() => {
  if (!hasComparison.value || !expandedRows.value.length) return expandedRows.value
  const visible = new Set<ComposableTableKey>(displayedVehicles.value.map(tankSlug))
  return expandedRows.value.filter(key => visible.has(key))
})

const scale = computed(() => {
  const minTickSpacing = compactPlot.value ? 38 : 60
  return intervalScale(orderedVehicles.value, intervalMetrics.value, axisWidth.value, previousValue, minTickSpacing)
})

const emptyMessage = computed(() => {
  if (isErrorStatus(props.status)) return 'Не удалось загрузить планки техники'
  return props.vehicles.length ? 'Танки не найдены' : 'В выбранном регионе пока нет данных'
})

const valueBarStyle = useMetricValueBars(orderedVehicles, slots, (vehicle, metric) => vehicle[metric],
  { enabled: showValueBars, extendedPalette })

const comparisonCandidates = computed<ComparisonCandidate[]>(() => filteredVehicles.value
  .filter(vehicle => !isCompared(vehicle))
  .map(vehicle => ({ vehicle, selection: selectionFor(vehicle) })))

function tankType(value: string | null) {
  if (!value || !isVehicleType(value)) return 'any'
  return value
}

function selectionFor(vehicle: VehicleStatisticsRow) {
  return vehicleHistorySelection(vehicle, { levels: [], types: [], nations: [] })
}

function isCompared(vehicle: VehicleStatisticsRow) {
  return props.comparedKeys.includes(comparisonRowKey(vehicle.rowKey, selectionFor(vehicle)))
}

function historySource(vehicle: VehicleStatisticsRow): ComparisonSource {
  return {
    tag: vehicle.rowKey,
    rowKey: vehicle.rowKey,
    name: vehicleName(vehicle),
    color: availableSlots[definition.value.slots[0]].color ?? '#52ddc6',
    selection: selectionFor(vehicle),
    enabled: true,
    filters: props.filters,
    sampleNumber: 1,
  }
}

function onSort(key: ColumnKey, event: MouseEvent) {
  if (key === 'compare' || key === 'expand' || key === 'intervals') return
  sorting.toggle(key, event.altKey)
}

function tankSlug(row: AchievementStatisticsRow) {
  return props.tanks.byTag.get(row.rowKey)!
}

function onLinkClick(event: MouseEvent) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0)
    return event.stopPropagation()
  event.preventDefault()
}

function setExpandedRows(keys: ComposableTableKey[]) {
  if (props.status !== success) return
  expandedRows.value = keys
  if (!keys.includes(pinnedSlug.value)) pinnedSlug.value = ''
  tank.value = String(keys.at(-1) ?? '')
}

function onCellClick({ rowKey, column }: ComposableTableCellEvent<VehicleStatisticsRow, AchievementColumn>) {
  if (column.key === 'compare') return
  const keys = expandedRows.value
  if (keys.includes(rowKey)) return setExpandedRows(keys.filter(key => key !== rowKey))
  setExpandedRows([...keys, rowKey])
}

// Запись последней раскрытой строки в URL не должна закреплять её при обычном клике.
watch([tank, hasComparison], ([slug, comparing]) => {
  const fromLink = slug !== (expandedRows.value.at(-1) ?? '')
  if (fromLink) expandedRows.value = slug ? [slug] : []
  if (!fromLink && !comparing) return

  pinnedSlug.value = comparing ? '' : slug
  scrollPending = Boolean(pinnedSlug.value)
}, { immediate: true })

watch(pinnedTag, (tag, _, onCleanup) => {
  if (!tag || !scrollPending) return

  const frame = requestAnimationFrame(() => {
    table.value?.querySelector('.achievement-stats')?.scrollIntoView()
    scrollPending = false
  })
  onCleanup(() => cancelAnimationFrame(frame))
}, { flush: 'post' })

watch(availableNations, available => {
  const nations = localFilters.value.nations.filter(nation => available.includes(nation))
  if (nations.length !== localFilters.value.nations.length) localFilters.value = { ...localFilters.value, nations }
}, { immediate: true })
watch([search, localFilters, () => props.vehicles], () => displayLimit.value = PAGE_SIZE)
</script>

<style scoped lang="scss">
@use '../shared/table/utils/metricValueBars.scss' as *;

.achievement-table {
  @include metric-value-bars;

  min-width: 0;
  font-size: 14px;

  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;

    .search {
      flex: 0 1 240px;
      min-width: 0;
      width: 240px;
    }

    .settings {
      display: flex;
      align-items: center;
      gap: 8px;
      max-width: 100%;
      margin-left: auto;
    }

    .delta-period {
      flex: none;
    }
  }

  &.compact-toolbar .toolbar {
    --toolbar-button-width: 36px;
    --toolbar-button-height: 36px;
    --options-select-height: 36px;
    --options-select-font-size: 13px;

    .search {
      flex: 1 0 calc(100% - var(--toolbar-button-width) - 8px);
      height: 36px;
    }

    .view {
      --segmented-control-height: 36px;
      --option-button-font-size: 13px;
      --option-button-padding: 0 4px;
      flex: 1 0 156px;
    }

    .settings {
      min-width: 0;
      gap: 6px;
    }

    .delta-sort {
      min-height: 36px;
      font-size: 13px;
      white-space: nowrap;
    }

    .delta-period {
      flex: 0 1 auto;
      min-width: 0;
      margin-left: auto;
    }
  }

  .achievement-stats {
    --composable-table-cell-padding: 0 3px;
    scroll-margin-top: var(--composable-table-sticky-top);

    .tank-link {
      display: block;
      height: 100%;
      align-content: center;
      color: inherit;
    }

    :deep(.composable-table-cell.interactive:hover) {
      background: none;
    }

    @media (hover: hover) and (pointer: fine) {
      :deep(.composable-table-line:hover) {
        background: rgba(255, 255, 255, 0.04);
      }
    }
  }

  &.intervals {
    --interval-accent: #c6a1ff;
    --interval-inset: 19px;

    &.mastery {
      --interval-accent: #ffd184;
    }

    :deep(.achievement-stats > .content) {
      overflow-y: visible;
    }

    :deep(.heading:has(> .metric-icon)),
    .metric-value {
      color: var(--interval-accent);
    }

    // Продлеваем сетку только вверх, чтобы она не заходила на раскрытую историю.
    :deep(.composable-table-row + .composable-table-row.expanded),
    :deep(.composable-table-row.expanded + .composable-table-row) {
      --interval-grid-top: calc(-1 * var(--composable-table-expanded-gap));
    }
  }

  .interval-heading {
    width: 100%;

    .interval-sort {
      display: flex;
      align-items: center;
      justify-content: center;

      .interval-option {
        width: 42px;
        color: #aab2c2;

        &.selected {
          color: var(--interval-accent);
        }

        svg {
          width: 30px;
          height: 30px;
        }
      }
    }

    .axis {
      height: 20px;
      position: relative;
      margin: 6px calc(var(--interval-inset) - 1px) 0;
      color: #aab2c2;
      font-size: 13px;

      span {
        position: absolute;
        transform: translateX(-50%);
        white-space: nowrap;
      }
    }
  }

  &.compact-plot {
    --interval-inset: 16px;

    .interval-heading,
    :deep(.heading:has(> .interval-heading)) {
      display: contents;
    }

    .interval-sort .interval-option {
      flex: 1;

      svg {
        width: 36px;
        height: 36px;
      }
    }

    .axis {
      grid-column: -2 / -1;
      grid-row: 2;
      margin-inline: var(--interval-inset);
      font-size: 11px;
      color: #b4bccb;
    }
  }

  .delta-sort {
    display: flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    -webkit-user-select: none;
    user-select: none;
    color: rgba(255, 255, 255, 0.8);

    input {
      flex: none;
      margin: 0;
      accent-color: var(--blue-thin-color);
    }
  }

  .metric-content {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;

    &.with-bar {
      padding: 0 8px;
    }

    .metric-delta {
      flex: none;
      min-width: 4ch;
      text-align: left;
    }
  }

  &.stacked-deltas .metric-content {
    flex-direction: column;
    gap: 2px;

    .metric-delta {
      min-width: 0;
      font-size: 12px;
      text-align: center;
    }
  }

  .heading-icon {
    display: block;
    width: 40px;
    height: 40px;
  }

  .type-heading {
    width: 24px;
    height: 24px;
  }

  .vehicle-type {
    display: block;
    width: 16px;
    height: 18px;
    margin: auto;
  }

  .arrow {
    display: block;
    width: 12px;
    height: 12px;
    margin: auto;
    color: rgba(255, 255, 255, 0.55);
  }

  .history-compare {
    margin: 0;
    background: rgba(255, 255, 255, 0.05);
  }

  .text-button {
    color: var(--blue-thin-color);

    &:hover {
      color: var(--blue-thin-color-hover);
    }
  }

  .show-more {
    display: block;
    width: 100%;
    padding: 18px;
    font-size: inherit;
  }
}
</style>
