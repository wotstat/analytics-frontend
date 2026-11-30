<template>
  <StatisticsMetaFrame :brand :label :background class="table-meta">
    <template v-if="$slots.background" #background>
      <slot name="background" />
    </template>
    <div class="intro">
      <h2>{{ heading }}</h2>
      <div v-if="subtitle || $slots.labels" class="selection">
        <b v-if="subtitle">{{ subtitle }}</b>
        <slot name="labels" />
      </div>
    </div>

    <div v-if="state === 'ready' && hasRows" class="table-composition">
      <div class="table-panel">
        <slot />
      </div>
    </div>
    <div v-else class="state">{{ stateMessage }}</div>
  </StatisticsMetaFrame>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue'
import StatisticsMetaFrame from './StatisticsMetaFrame.vue'
import type { StatisticsMetaState } from './utils/types'

const props = defineProps<{
  brand: string
  label: string
  heading: string
  subtitle?: string
  hasRows: boolean
  state: StatisticsMetaState
  background?: Component
}>()
const stateMessage = computed(() => {
  if (props.state === 'error') return 'Не удалось загрузить статистику'
  if (props.state === 'loading') return 'Загружаем статистику…'
  return 'По выбранным фильтрам нет данных'
})
</script>

<style scoped lang="scss">
.table-meta {
  .intro {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 320px;
    align-items: center;
    gap: 32px;

    h2 {
      margin: 0;
      font-size: 61px;
      line-height: 1.03;
    }

    .selection {
      display: flex;
      flex-direction: column;
      gap: 7px;
      line-height: 1.3;
      font-size: 19px;
      color: var(--meta-card-muted);
      text-align: right;
      overflow-wrap: anywhere;
      overflow: hidden;
      max-height: 6.5em;
    }

    .selection b {
      color: #e9eaf5;
      font-size: 23px;
      font-weight: 500;
    }
  }

  .table-composition {
    flex: 1;
    min-height: 0;
    margin-top: 32px;
  }

  .state {
    margin-top: 90px;
    color: var(--meta-card-muted);
    font-size: 30px;
  }

  .table-panel {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    width: calc(100% + 26px);
    margin-left: -13px;
  }
}
</style>
