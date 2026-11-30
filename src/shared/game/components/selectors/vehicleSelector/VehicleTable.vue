<template>
  <div class="table" :class="{ 'modal-mode': isModal }" :style="{ '--vehicle-row-height': `${rowHeight}px` }">
    <div class="table-container deep-nice-scrollbar" :class="{ 'fast-scroll': isFastScroll }">
      <TableView ref="table" :delegate />
    </div>
  </div>
</template>


<script setup lang="ts">
import { computed, ref, triggerRef, watch, useTemplateRef } from 'vue'
import TableView from '@/shared/uiKit/tableView/TableView.vue'
import { type ComponentInstance } from '@/shared/utils/types/ComponentInstance.ts'

import { type VehicleLineData, VehicleLine as VehicleLineCell } from './VehicleLine.ts'
import { TableViewDelegate } from '@/shared/uiKit/tableView/tableView/TableView.ts'
import { HeaderLine } from '@/shared/uiKit/tableView/tableView/default/HeaderLine.ts'
import { GameVendor } from '@/shared/game/domain/wot.ts'


const table = useTemplateRef<ComponentInstance<typeof TableView>>('table')

const props = defineProps<{
  displaySections: {
    header: string,
    lines: VehicleLineData[]
  }[]
  game: GameVendor
  isModal?: boolean
}>()

const selected = defineModel<Set<string>>('selected', { required: true })
const scrollVelocity = ref(0)
const rowHeight = computed(() => props.isModal ? 42 : 35)

const target = computed(() => props.displaySections)

watch(() => target.value, (value, old) => {
  table.value?.dataDidUpdate()
  if (old.length != value.length || old.some((section, index) => section.lines.length != value[index].lines.length)) {
    table.value?.scrollTo({ section: 0, row: 0 }, 'instant')
  }
})

const isFastScroll = computed((old) => {
  const velocity = Math.abs(scrollVelocity.value)

  if (old && velocity < 100) return false
  if (!old && velocity >= 1000) return true

  return old
})

function onClick(tag: string) {
  if (selected.value?.has(tag)) selected.value?.delete(tag)
  else selected.value?.add(tag)
  triggerRef(selected)
}


const delegate: TableViewDelegate = {

  onSetupComplete: (table) => {
    table.registerReusable(HeaderLine.reusableKey, () => new HeaderLine())
    table.registerReusable(VehicleLineCell.reusableKey, () => new VehicleLineCell(onClick, selected), 50)
  },

  numberOfSections: () => props.displaySections.length,
  numberOfRowsInSection: (_, section) => props.displaySections[section].lines.length,

  heightForCellByIndex: () => rowHeight.value,
  cellForIndex: (table, index) => {
    const cell = table.getReusable<VehicleLineCell>(VehicleLineCell.reusableKey)
    cell.configure(props.displaySections[index.section].lines[index.row], props.game)
    return { cell, reusableKey: VehicleLineCell.reusableKey }
  },

  heightForHeaderInSection: (_, section) => 33,
  headerCellForSection: (table, section) => {
    const cell = table.getReusable<HeaderLine>(HeaderLine.reusableKey)
    cell.setTitle(props.displaySections[section].header)
    return { header: cell, reusableKey: HeaderLine.reusableKey }
  },

  heightForFooterInSection: (_, section) => section == props.displaySections.length - 1 ? 10 : 15,

  onScrollVelocityChange: (_, velocity) => scrollVelocity.value = velocity
}

</script>


<style lang="scss" scoped>
@use './styles/vehicleLine.scss' as vehicleLine;

.table {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.table-container {
  width: calc(100% + 21px);
  flex: 0 1 auto;
  min-height: 0;
  height: 370px;
  position: relative;
  margin-left: -10px;
  user-select: none;

  --background-color: #2a2a2a;
}

.table.modal-mode {
  .table-container {
    flex: 1;
    height: auto;
    --background-color: #262626;

    :deep(.line .name p) {
      font-size: 14px;
    }
  }
}


:deep(.table-container) {

  .reusable-table {
    position: absolute;
    inset: 0;
  }

  &.fast-scroll {
    .line:not(.selected) {
      &::before {
        opacity: 0;
      }
    }
  }

  @include vehicleLine.vehicleLine;

  .header-line {
    background-color: var(--background-color);
    border-bottom: 1px solid #ffffff18;
    padding: 10px 7px 3px 7px;
    margin: 0 3px;
    position: sticky;
    top: 0;

    h5 {
      margin: 0;
    }
  }

  .scroll {
    &::-webkit-scrollbar-track {
      margin-block-end: 10px;
      margin-block-start: 35px;
    }
  }
}
</style>
