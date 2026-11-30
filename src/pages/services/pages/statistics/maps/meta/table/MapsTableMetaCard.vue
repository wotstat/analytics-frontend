<template>
  <TableMetaLayout
    brand="КАРТЫ"
    heading="Статистика карт"
    :label="`${regionLabel(filters)} · ${periodLabel(table.period)}`"
    :subtitle="modeLabel(filters)"
    :has-rows="rows.length > 0"
    :state
    :background>
    <template v-if="$slots.background" #background><slot name="background" /></template>
    <template v-if="details" #labels><span>{{ details }}</span></template>
    <MetaStatisticsTable
      class="map-table"
      :rows
      :columns
      :sort="primarySort?.key === 'name' ? undefined : primarySort"
      :name-sort="primarySort?.key === 'name' ? primarySort : undefined"
      name-icon="arena">
      <template #name="{ row }">
        <MinimapBackground
          class="row-image"
          :tag="row.tag"
          :game="row.game"
          :gameplay="row.gameplay"
          loading="eager" />
        <span class="row-name">{{ row.name }}</span>
      </template>
      <template #value="{ value }">
        <SpawnBalanceValue v-if="Array.isArray(value)"
          :first="value[0]"
          :second="value[1]" />
        <template v-else>{{ value }}</template>
      </template>
    </MetaStatisticsTable>
  </TableMetaLayout>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue'
import { dateToDbDate, type Status } from '@/db'
import type { RenderContext } from '@/meta/utils'
import MinimapBackground from '@/shared/game/components/minimap/minimapBackground/MinimapBackground.vue'
import { arenaCatalog } from '@/shared/game/domain/arenas/catalog'
import { vehicleCatalog } from '@/shared/game/domain/vehicles/catalog'
import { getTankName } from '@/shared/i18n/i18n'
import MetaStatisticsTable from '../../../shared/meta/MetaStatisticsTable.vue'
import TableMetaLayout from '../../../shared/meta/TableMetaLayout.vue'
import { modeLabel, periodLabel, regionLabel } from '../../../shared/meta/utils/labels'
import type { MetaTableColumn } from '../../../shared/meta/utils/types'
import { useStatisticsMetaReady } from '../../../shared/meta/utils/useStatisticsMetaReady'
import { mapBattleCountSlot, mapMetricKey, mapMetricShortLabel, mapMetrics, mapSlotFromKey, type MapMetricKey } from '../../metrics/catalog/mapMetrics'
import DeltaIcon from '../../metrics/delta.svg?component'
import SpawnBalanceValue from '../../metrics/SpawnBalanceValue.vue'
import { formatMapTableValue, mapTableRow, matchesMapRow, sortMapRows, type MapRow } from '../../table/utils/mapTableRows'
import { useMapTableStatistics } from '../../table/useMapTableStatistics'
import { tankNamesLabel, tankSelectionLabel } from '../utils/labels'
import { readMapMetaParams } from '../utils/params'
import { selectMapMetaSlots } from './selectMapMetaSlots'

const props = defineProps<{ context: RenderContext, background?: Component }>()
const { filters, table } = readMapMetaParams(new URL(props.context.url))
const { slots, sort } = selectMapMetaSlots(table)
const primarySort = sort[0]

const requested = new Map(slots.map(slot => [mapMetricKey(slot), slot]))
for (const { key } of sort) {
  if (key !== 'name') requested.set(key, mapSlotFromKey(key))
}
if (table.minBattles > 0 || sort.some(({ key }) => key !== 'name')) {
  requested.set(mapMetricKey(mapBattleCountSlot), mapBattleCountSlot)
}

const beforeDay = dateToDbDate(new Date())
const statistics = useMapTableStatistics(() => ({
  filters,
  onlyActual: table.onlyActual,
  days: table.period,
  beforeDay,
  columns: [...requested.values()],
}))
const state = useStatisticsMetaReady(() => {
  const statuses: Status[] = [statistics.status.value, arenaCatalog.value.status]
  if (filters.tankTags.length) statuses.push(vehicleCatalog.value.status)
  return statuses
})

const details = computed(() => {
  const selection = filters.tankTags.length
    ? tankNamesLabel(filters.tankTags.map(tag => getTankName(tag)))
    : tankSelectionLabel(filters)
  const search = table.search.trim()
  return [selection, search && `Поиск: ${search}`].filter(Boolean).join(' · ')
})

const rows = computed(() => {
  const { rows, values } = statistics
  const eligible = rows.value.map(mapTableRow).filter(row => matchesMapRow(row, values.value, table.search, table.minBattles))
  return sortMapRows(eligible, values.value, sort).slice(0, 5)
})

const columns = slots.map((slot): MetaTableColumn<MapRow, MapMetricKey, ReturnType<typeof formatMapTableValue>> => {
  const key = mapMetricKey(slot)
  const { icon, headingLabel, headingColor } = mapMetrics[slot.metric]
  return {
    key,
    icon,
    label: mapMetricShortLabel(slot) || headingLabel,
    headingColor,
    indicator: slot.delta ? DeltaIcon : undefined,
    format: row => formatMapTableValue(slot, statistics.values.value.get(key)?.get(row.tag)),
  }
})
</script>

<style scoped lang="scss">
.map-table {
  --meta-table-name-offset: 0px;
  --meta-table-column-width: 190px;

  :deep(.table-row > span) {
    white-space: nowrap;
  }

  .row-image {
    max-height: 83%;
    border-radius: 6px;
  }

  .row-name {
    font-size: 22px;
  }
}
</style>
