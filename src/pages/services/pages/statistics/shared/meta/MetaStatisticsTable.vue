<template>
  <div class="meta-statistics-table" :style="{ '--meta-table-columns': gridColumns }">
    <div class="table-head table-line">
      <div class="name-heading">
        <EfficiencyIcon :icon="nameIcon" class="icon" />
        <span v-if="nameSort" class="sort-marker" :class="{ ascending: nameSort.ascending }" />
      </div>

      <div v-for="column in columns" :key="column.key" class="numeric-heading">
        <div class="heading-symbol">
          <EfficiencyIcon :icon="column.icon" class="icon" />
          <component v-if="column.indicator" :is="column.indicator" class="indicator" />
          <span v-if="column.label"
            class="aggregation-label"
            :style="{ color: column.headingColor }">{{ column.label }}</span>
        </div>
        <span v-if="sort?.key === column.key" class="sort-marker" :class="{ ascending: sort.ascending }" />
      </div>
    </div>

    <div v-for="row in rows" :key="row.rowKey" class="table-line table-row">
      <div class="name-cell">
        <slot name="name" :row />
      </div>
      <span v-for="column in columns" :key="column.key" class="mt-font">
        <slot name="value" :value="column.format(row)">{{ column.format(row) }}</slot>
        <slot name="detail" :row :metric="column.key" />
      </span>
    </div>
  </div>
</template>

<script setup lang="ts" generic="Row extends { rowKey: string }, Key extends string, Value">
import '@/styles/mtfont.scss'
import { computed } from 'vue'
import type { IconType } from '@/shared/game/components/efficiencyIcon/utils'
import EfficiencyIcon from '@/shared/game/components/efficiencyIcon/IconRenderer.vue'
import type { MetaTableColumn } from './utils/types'

const props = defineProps<{
  rows: readonly Row[]
  columns: readonly MetaTableColumn<Row, Key, Value>[]
  sort?: { key: Key, ascending: boolean }
  nameSort?: { ascending: boolean }
  nameIcon: IconType
}>()

const gridColumns = computed(() => ['minmax(0, 1fr)', ...props.columns.map(() => 'var(--meta-table-column-width)')].join(' '))
</script>

<style scoped lang="scss">
.meta-statistics-table {
  --meta-table-value-size: 25px;
  --meta-table-icon-size: 64px;
  --meta-table-column-width: 145px;

  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  border: 1px solid #ffffff22;
  border-bottom: 0;
  border-radius: 17px 17px 0 0;
  overflow: hidden;
  background: linear-gradient(115deg, #1b2839f5, #192032f5);
  box-shadow: 0 25px 70px #0004;
  font-variant-numeric: tabular-nums;

  .table-line {
    display: grid;
    grid-template-columns: var(--meta-table-columns);
    align-items: center;
    padding: 0 26px;
    column-gap: 12px;

    > span {
      text-align: center;
    }
  }

  .table-head {
    height: 68px;
    flex-shrink: 0;
    background: #ffffff07;
    color: var(--meta-card-muted);

    .icon {
      width: var(--meta-table-icon-size);
      height: var(--meta-table-icon-size);
    }

    .name-heading {
      position: relative;
      display: flex;
      align-items: center;
      align-self: stretch;
      justify-self: start;
      width: var(--meta-table-icon-size);
      margin-left: var(--meta-table-name-offset, 84px);
    }
  }

  .sort-marker {
    position: absolute;
    z-index: 1;
    left: 50%;
    bottom: -1px;
    width: 40px;
    height: 1px;
    background: currentColor;
    transform: translateX(-50%);

    &::after {
      content: '';
      position: absolute;
      left: 50%;
      top: 0;
      width: 12px;
      height: 6px;
      background: currentColor;
      clip-path: polygon(0 0, 100% 0, 50% 100%);
      transform: translateX(-50%);
    }

    &.ascending::after {
      top: auto;
      bottom: 0;
      clip-path: polygon(50% 0, 100% 100%, 0 100%);
    }
  }

  .numeric-heading {
    position: relative;
    display: grid;
    place-items: center;
    align-self: stretch;
    font-weight: 600;

    .heading-symbol {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .icon {
      flex-shrink: 0;
    }

    .indicator {
      position: absolute;
      width: 16px;
      height: 16px;
      top: 7px;
      right: -2px;
    }

    .aggregation-label {
      margin-top: calc(var(--meta-table-icon-size) * -0.2);
      font-size: calc(var(--meta-table-value-size) * 0.56);
      line-height: 1.1;
      white-space: nowrap;
    }
  }

  .table-row {
    flex: 1;
    min-height: 0;
    max-height: 79px;
    border-top: 1px solid #ffffff12;
    font-size: var(--meta-table-value-size);
    font-weight: 600;

    > .mt-font {
      font-weight: 800;
    }

    &:nth-child(even) {
      background: #ffffff03;
    }
  }

  .name-cell {
    display: flex;
    align-items: center;
    align-self: stretch;
    gap: 9px;
    min-width: 0;
    min-height: 0;

    :deep(.row-image) {
      flex-shrink: 0;
      width: auto;
      height: 100%;
      object-fit: contain;
    }

    :deep(.row-name) {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}
</style>
