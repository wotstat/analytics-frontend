<template>
  <div class="legend" :class="`legend-${props.layout}`">
    <LegendEntry v-for="item in items"
      :key="item.tag"
      v-tooltip-target:legend.instant="item"
      :item
      :legend
      :toggleable
      :highlightable
      :color-editable
      :removable
      :marker-style="resolvedMarkerStyle"
      @color-change="(item, color) => emit('colorChange', item, color)"
      @remove="item => emit('remove', item)">
      <template v-if="slots.label" #default>
        <slot name="label" :item />
      </template>
    </LegendEntry>
    <DefineTooltip v-if="slots.tooltip"
      :placement="tooltipPlacement"
      :arrow-size="7"
      :viewport-offset="popoverViewportOffset">
      <template #default="item">
        <slot name="tooltip" :item />
      </template>
    </DefineTooltip>
  </div>
</template>


<script setup lang="ts" generic="TItem extends LegendItem">
import { computed, onBeforeUnmount, watch } from 'vue'
import { popoverViewportOffset } from '@/pages/shared/header/useAdditionalHeaderHeight'
import type { PlacementParam } from '@/shared/uiKit/popover/utils'
import { defineTooltip } from '@/shared/uiKit/tooltip/tooltip'
import type { LegendItem, LegendModel } from './useLegend'
import { resolveMarkerStyle, type MarkerStyle } from '../utils/markerStyle'
import LegendEntry from './LegendEntry.vue'

type Props<TItem extends LegendItem> = {
  legend: LegendModel<TItem>
  layout?: 'horizontal' | 'vertical'
  toggleable?: boolean
  highlightable?: boolean
  colorEditable?: boolean
  removable?: boolean
  markerStyle?: MarkerStyle
  tooltipPlacement?: PlacementParam
}

const props = withDefaults(defineProps<Props<TItem>>(), {
  layout: 'horizontal',
  toggleable: false,
  highlightable: false,
  tooltipPlacement: (): PlacementParam => ['top-float', 'right-float', 'bottom-float'],
})

const emit = defineEmits<{
  colorChange: [item: TItem, color: string]
  remove: [item: TItem]
}>()

const slots = defineSlots<{
  label?(props: { item: TItem }): unknown
  tooltip?(props: { item: TItem }): unknown
}>()

const { DefineTooltip, vTooltipTarget } = defineTooltip<TItem>(
  { touchBehavior: 'disabled' },
  () => ({ disabled: !slots.tooltip }),
)

const items = computed(() => props.legend.items.value)
const resolvedMarkerStyle = computed(() => resolveMarkerStyle(props.markerStyle, items.value.length))

watch(() => props.highlightable, highlightable => {
  if (!highlightable) props.legend.clearHighlight()
})

watch(() => props.legend, (_, previousLegend) => previousLegend.clearHighlight())

onBeforeUnmount(() => props.legend.clearHighlight())

</script>


<style lang="scss" scoped>
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3em 1em;
  font-size: 14px;

  &-horizontal {
    flex-direction: row;
  }

  &-vertical {
    flex-direction: column;
  }
}
</style>
