<template>
  <StatisticsHistoryChart :series="lines" :from :until :format-value="(value, step) => formatMetaSlotValue(slot, value, step)" />
</template>

<script setup lang="ts">
import { battleStatisticsFromDay } from '../../../../shared/history/period/battleStatisticsDates'
import { formatMetaSlotValue } from '../../utils/format'
import StatisticsHistoryChart from '../../../../shared/meta/chart/StatisticsHistoryChart.vue'
import type { Slot } from '../../../metrics/catalog/vehicleMetrics'
import { vehicleHistoryPoints, type MetaHistorySeries, type MetaHistoryOptions } from './MetaHistoryChart'

const props = defineProps<{ series: MetaHistorySeries[], slot: Slot, until: number, options?: MetaHistoryOptions }>()
const { series, slot, until, options = {} } = props
const from = Date.parse(`${options.fromDay ?? battleStatisticsFromDay}T00:00:00Z`)
const lines = series.map(source => ({
  color: source.color, points: vehicleHistoryPoints(source, slot, from, until, options),
}))
</script>
