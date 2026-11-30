<template>
  <TableMetaLayout
    brand="ТЕХНИКА"
    :label
    :heading
    :subtitle
    :has-rows="rows.length > 0"
    :state
    :background>
    <template v-if="$slots.background" #background>
      <slot name="background" />
    </template>
    <template v-if="labels.length" #labels>
      <span>
        <template v-for="(label, index) in labels" :key="index">
          <template v-if="index"> · </template><span :class="{ 'mt-font': label.level }">
            <template v-if="label.types">
              <template v-for="(type, typeIndex) in label.types" :key="type">
                <template v-if="typeIndex">, </template>
                <MetaVehicleType :type />
              </template>
            </template>
            <template v-else>{{ label.text }}</template>
          </span>
        </template>
      </span>
    </template>
    <MetaVehicleTable :rows="rows.slice(0, 5)" :slots :sort>
      <template v-if="$slots.detail" #detail="cell"><slot name="detail" v-bind="cell" /></template>
    </MetaVehicleTable>
  </TableMetaLayout>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import type { VehicleStatisticsRow } from '../../shared/types'
import type { Slot } from '../../metrics/catalog/vehicleMetrics'
import type { SortOrder } from '../../table/utils/useVehicleSorting'
import type { SelectionLabel } from '../utils/selectionLabels'
import TableMetaLayout from '../../../shared/meta/TableMetaLayout.vue'
import type { StatisticsMetaState } from '../../../shared/meta/utils/types'
import MetaVehicleTable from './MetaVehicleTable.vue'
import MetaVehicleType from './MetaVehicleType.vue'

defineProps<{
  label: string
  heading: string
  subtitle?: string
  labels: SelectionLabel[]
  rows: VehicleStatisticsRow[]
  slots: readonly Slot[]
  sort: SortOrder[]
  state: StatisticsMetaState
  background?: Component
}>()
</script>
