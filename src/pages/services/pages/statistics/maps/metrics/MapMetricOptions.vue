<template>
  <ColumnSelector
    ref="selector"
    v-model:open="open"
    :selected-count="selected.length"
    :max-slots
    :target
    :title
    :placement
    @clear="emit('clear')"
    @reset="emit('reset')"
    @dismiss-options="optionsOpen = false">
    <template #default="{ isModal }">
      <div class="map-columns" :class="{ 'modal-mode': isModal }">
        <section v-for="category in mapMetricCategories"
          :key="category.title"
          class="panel-section"
          :style="{ '--panel-heading-color': category.color }">
          <h3>{{ category.title }}</h3>
          <div class="tiles">
            <MetricSelectionTile v-for="metric in category.metrics"
              :key="metric.id"
              :metric
              :is-modal
              :show-tooltips="open"
              :selected="selectedVariants(metric.id).length > 0"
              :disabled="isTileDisabled(metric.id)"
              :action="!!(metric.aggregations || metric.delta)"
              :action-open="optionsOpen && optionsMetric === metric.id"
              :action-active="selectedVariants(metric.id).some(slot => slot.delta || slot.aggregation !== 'value')"
              :selection-count="selectedVariants(metric.id).length"
              :variant="tileLabel(metric.id)"
              :variant-tooltip="showDeltaOnTile(metric.id) ? mapDeltaLabel : undefined"
              @pointerenter="hoverTile(metric.id, $event)"
              @pointerleave="selector?.setLimitHovered(false)"
              @disabled-click="selector?.showLimitFeedback()"
              @select="selectMetric(metric.id)"
              @action="openOptions(metric.id, $event)">
              <template v-if="showDeltaOnTile(metric.id)" #variant-icon>
                <DeltaIcon width="12" height="12" />
              </template>
            </MetricSelectionTile>
          </div>
        </section>
      </div>

      <MetricOptionsPopover v-if="optionsDefinition"
        v-model="optionsOpen"
        :target="optionsTrigger"
        :label="optionsDefinition.label"
        :width="300"
        :color="optionsDefinition.color"
        :sections="sections"
        :selected="selectedOptions"
        :can-select="canSelectOption"
        @select="selectOption"
        @limit-hover="selector?.setLimitHovered($event)"
        @disabled-click="selector?.showLimitFeedback()">
        <template v-if="showModeSwitch" #toolbar="{ isModal }">
          <div class="segments" :class="{ wide: isModal }">
            <button v-for="mode in aggregationModes"
              :key="mode.value"
              type="button"
              :class="{ active: optionsMode === mode.value }"
              v-tooltip:mapMetricMode="{ text: mode.label, disabled: !optionsOpen }"
              @click="optionsMode = mode.value">
              <Icon v-if="mode.value === 'overall'"
                :icon="optionsDefinition.icon"
                class="value-icon"
                width="16"
                height="16" />
              <DeltaIcon v-else width="16" height="16" />
              <span v-if="selectedCounts[mode.value]" class="selection-count">
                {{ selectedCounts[mode.value] }}
              </span>
            </button>
          </div>
        </template>
      </MetricOptionsPopover>
    </template>
  </ColumnSelector>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import Icon from '@/shared/game/components/efficiencyIcon/Icon.vue'
import type { PlacementParam, PopoverTarget } from '@/shared/uiKit/popover/utils'
import { aggregationSections, type MetricOptionSection } from '../../shared/columnSelector/utils/aggregations'
import ColumnSelector from '../../shared/columnSelector/ColumnSelector.vue'
import MetricSelectionTile from '../../shared/columnSelector/MetricSelectionTile.vue'
import MetricOptionsPopover from '../../shared/columnSelector/MetricOptionsPopover.vue'
import DeltaIcon from './delta.svg'
import { mapDeltaLabel, mapMetricCategories, mapMetrics, mapMetricShortLabel, type MapAggregation, type MapMetric, type MapMetricSlot } from './catalog/mapMetrics'

type MapMetricOption = MapAggregation | 'delta'

const props = defineProps<{
  selected: readonly MapMetricSlot[]
  maxSlots?: number
  target?: PopoverTarget | null
  title?: string
  placement?: PlacementParam
}>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
  select: [slot: MapMetricSlot]
  removeMetric: [metric: MapMetric]
  clear: []
  reset: []
}>()
const selector = useTemplateRef('selector')
const optionsOpen = ref(false)
const optionsTrigger = shallowRef<HTMLButtonElement | null>(null)
const optionsMetric = ref<MapMetric | null>(null)
const optionsDefinition = computed(() => optionsMetric.value ? mapMetrics[optionsMetric.value] : null)
const showModeSwitch = computed(() => Boolean(optionsDefinition.value?.delta && optionsDefinition.value.aggregations?.length))
const valuesLabel = 'Значения'
const aggregationModes = [
  { value: 'overall', label: valuesLabel },
  { value: 'delta', label: mapDeltaLabel },
] as const
const optionsMode = ref<typeof aggregationModes[number]['value']>('overall')

const selectedOptionSlots = computed(() => props.selected.filter(slot => slot.metric === optionsMetric.value))
const selectedCounts = computed(() => {
  const delta = selectedOptionSlots.value.filter(slot => slot.delta).length
  return { overall: selectedOptionSlots.value.length - delta, delta }
})
const selectedOptions = computed<MapMetricOption[]>(() => {
  if (!showModeSwitch.value) return selectedOptionSlots.value.map(slot => slot.delta ? 'delta' : slot.aggregation)
  return selectedOptionSlots.value
    .filter(slot => Boolean(slot.delta) === (optionsMode.value === 'delta'))
    .map(slot => slot.aggregation)
})

const sections = computed<MetricOptionSection<MapMetricOption>[]>(() => {
  const metric = optionsDefinition.value
  if (!metric) return []
  if (metric.aggregations?.length) return aggregationSections<MapMetricOption>('value', metric.aggregations, key => key)
  if (metric.delta) return [{ options: [{ value: 'value', label: valuesLabel }, { value: 'delta', label: mapDeltaLabel }] }]
  return [{ options: [{ value: 'value', label: metric.label }] }]
})

function selectedVariants(metric: MapMetric) {
  return props.selected.filter(slot => slot.metric === metric)
}

function hasDelta(metric: MapMetric) {
  return selectedVariants(metric).some(slot => slot.delta)
}

function showDeltaOnTile(metric: MapMetric) {
  const selected = selectedVariants(metric)
  return selected.length === 1 && selected[0].delta === true
}

function isTileDisabled(metric: MapMetric) {
  return props.maxSlots !== undefined && props.selected.length >= props.maxSlots && !selectedVariants(metric).length
}

function canSelectOption(option: MapMetricOption) {
  return props.maxSlots === undefined || props.selected.length < props.maxSlots || selectedOptions.value.includes(option)
}

function hoverTile(metric: MapMetric, event: PointerEvent) {
  selector.value?.setLimitHovered(event.pointerType === 'mouse' && isTileDisabled(metric))
}

function tileLabel(metric: MapMetric) {
  const selected = selectedVariants(metric)
  if (selected.length !== 1) return ''
  if (selected[0].aggregation === 'value' && mapMetrics[metric].aggregations?.length) return 'Сред.'
  return mapMetricShortLabel(selected[0])
}

function openOptions(metric: MapMetric, event: MouseEvent) {
  if (optionsOpen.value && optionsMetric.value === metric) {
    optionsOpen.value = false
    return
  }

  optionsMetric.value = metric
  optionsMode.value = showModeSwitch.value && props.maxSlots === undefined && hasDelta(metric) ? 'delta' : 'overall'
  optionsTrigger.value = event.currentTarget as HTMLButtonElement
  optionsOpen.value = true
}

function selectMetric(metric: MapMetric) {
  optionsOpen.value = false
  if (props.maxSlots !== undefined && selectedVariants(metric).length) {
    selector.value?.acceptLimitTip()
    emit('removeMetric', metric)
    return
  }

  emit('select', { metric, aggregation: 'value' })
}

function selectOption(option: MapMetricOption) {
  const metric = optionsMetric.value
  if (metric === null) return
  if (props.maxSlots !== undefined && selectedOptions.value.includes(option)) selector.value?.acceptLimitTip()
  const aggregation = option === 'delta' ? 'value' : option
  const delta = option === 'delta' || (showModeSwitch.value && optionsMode.value === 'delta')
  emit('select', { metric, aggregation, delta: delta ? true : undefined })
}
</script>

<style scoped lang="scss">
.map-columns {
  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(250px, 100%), 1fr));
    gap: 6px;
  }

  &.modal-mode h3 {
    font-size: 16px;
  }
}

.selection-count {
  position: absolute;
  display: grid;
  place-items: center;
  min-width: 12px;
  height: 12px;
  border-radius: 6px;
  background: var(--selection-tile-accent, var(--blue-thin-color));
  color: white;
  font-size: 9px;
}

.segments {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 2px;
  padding: 2px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  font-weight: 600;

  button {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 22px;
    padding: 0 8px;
    border-radius: 4px;
    color: rgba(255, 255, 255, 0.55);

    @media (hover: hover) and (pointer: fine) {
      &:hover {
        background: rgba(255, 255, 255, 0.08);
      }
    }

    &.active {
      background: rgba(255, 255, 255, 0.14);
      color: white;
    }
  }

  .value-icon {
    transform: scale(1.75);
  }

  .selection-count {
    top: -3px;
    right: -3px;
    line-height: 1;
  }

  &.wide {
    width: 100%;

    button {
      min-height: 32px;
    }

    .value-icon {
      transform: scale(2.15);
    }

    .selection-count {
      top: -4px;
      right: -4px;
      min-width: 18px;
      height: 18px;
      border-radius: 9px;
      font-size: 11px;
    }
  }
}
</style>
