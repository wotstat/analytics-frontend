<template>
  <MetaStatisticsTable
    :rows
    :columns
    :sort="metricSort"
    :name-sort="vehicleSort"
    name-icon="tank">
    <template #name="{ row }">
      <VehicleImage v-if="row.tankTag"
        class="row-image"
        :tag="row.tankTag"
        size="preview"
        :game="regionToGame(row.region)"
        loading="eager" />
      <MetaVehicleName :vehicle="row" class="row-name" />
    </template>
    <template v-if="$slots.detail" #detail="cell"><slot name="detail" v-bind="cell" /></template>
  </MetaStatisticsTable>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { createNumberFormatter } from '@/shared/utils/processors/createNumberFormatter'
import VehicleImage from '@/shared/game/components/vehicles/vehicleImage/VehicleImage.vue'
import { regionToGame } from '@/shared/game/domain/wot'
import type { VehicleStatisticsRow } from '../../shared/types'
import MetaVehicleName from './MetaVehicleName.vue'
import { formatMetaSlotValue } from '../utils/format'
import { availableSlots, type Slot } from '../../metrics/catalog/vehicleMetrics'
import MetaStatisticsTable from '../../../shared/meta/MetaStatisticsTable.vue'
import type { MetaTableColumn } from '../../../shared/meta/utils/types'
import type { SortOrder } from '../../table/utils/useVehicleSorting'

const props = defineProps<{ rows: VehicleStatisticsRow[], slots: readonly Slot[], sort: readonly SortOrder[] }>()

const primarySort = computed(() => props.sort[0])
const columns = computed(() => props.slots.map((slot): MetaTableColumn<VehicleStatisticsRow, Slot> => {
  const { icon, headingLabel, headingColor } = availableSlots[slot]
  return { key: slot, icon, label: headingLabel, headingColor, format: row => formatValue(slot, row[slot]) }
}))
const vehicleSort = computed(() => {
  const order = primarySort.value
  if (order?.key === 'name' || order?.key === 'tankLevel' || order?.key === 'tankType') return order
})
const metricSort = computed(() => {
  const order = primarySort.value
  if (!order || order.key === 'name' || order.key === 'tankLevel' || order.key === 'tankType') return
  return { key: order.key, ascending: order.ascending }
})
const percentFormat = createNumberFormatter({ minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false })
const decimalFormat = createNumberFormatter({ maximumFractionDigits: 2 })
const distanceFormat = createNumberFormatter({ maximumFractionDigits: 0 })

function formatValue(slot: Slot, value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return '—'
  const format = availableSlots[slot].format
  if (format === 'percent') return `${percentFormat(value)}%`
  if (format === 'decimal') return decimalFormat(value)
  if (format === 'distance') return distanceFormat(value)
  return formatMetaSlotValue(slot, value)
}
</script>
