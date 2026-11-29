<template>
  <SelectionTile
    class="metric-tile"
    :class="{ 'with-subtitle': metric.subtitle, 'modal-mode': isModal }"
    :accent-color="metric.color"
    :selected
    :disabled
    report-disabled-click
    :action
    :action-open
    :action-active
    v-tooltip="{ text: metric.label, disabled: !showTooltips || !overflowing, placement: ['top-float', 'bottom-float'] }"
    @select="emit('select', $event)"
    @action="emit('action', $event)"
    @disabled-click="emit('disabledClick', $event)">
    <Icon :icon="metric.icon" class="icon" :style="{ color: metric.color }" />
    <span class="text">
      <MetricLabel :text="metric.label" @overflow="overflowing = $event" />
      <span v-if="metric.subtitle" class="subtitle">{{ metric.subtitle }}</span>
    </span>
    <span v-if="variant || $slots['variant-icon']"
      class="variant"
      v-tooltip="{ text: variantTooltip ?? '', disabled: !showTooltips || !variantTooltip }">
      <slot name="variant-icon" />
      {{ variant }}
    </span>
    <template #action>
      <EllipsisIcon width="18" height="18" />
      <span v-if="selectionCount && selectionCount > 1"
        class="selection-badge"
        :style="{ color: metric.badgeTextColor }">
        {{ selectionCount }}
      </span>
    </template>
  </SelectionTile>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import EllipsisIcon from '@/assets/icons/ellipsis.svg'
import Icon from '@/shared/game/components/efficiencyIcon/Icon.vue'
import SelectionTile from '@/shared/ui/selectionTile/SelectionTile.vue'
import MetricLabel from './MetricLabel.vue'
import type { MetricTileDefinition } from './utils/metricPresentation'

defineProps<{
  metric: Pick<MetricTileDefinition, 'label' | 'icon' | 'color' | 'subtitle' | 'badgeTextColor'>
  selected?: boolean
  disabled?: boolean
  action?: boolean
  actionOpen?: boolean
  actionActive?: boolean
  selectionCount?: number
  variant?: string
  variantTooltip?: string
  showTooltips?: boolean
  isModal?: boolean
}>()
const emit = defineEmits<{
  select: [event: MouseEvent]
  action: [event: MouseEvent]
  disabledClick: [event: MouseEvent]
}>()
const overflowing = ref(false)
</script>

<style scoped lang="scss">
.metric-tile {
  --selection-tile-main-padding: 2px 6px;
  --selection-tile-gap: 8px;

  :deep(.main:has(+ .action)) {
    padding-right: 0;
  }

  &.with-subtitle {
    --selection-tile-main-padding: 7px 6px;
  }

  .icon {
    flex: none;
    width: 34px;
    height: 34px;
    margin: -2px;
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .subtitle {
    color: rgba(255, 255, 255, 0.45);
    font-size: 11px;
    line-height: 1.3;
  }

  .variant {
    display: flex;
    flex: none;
    align-items: center;
    margin-left: auto;
    color: rgba(255, 255, 255, 0.55);
    font-size: 11px;
    white-space: nowrap;
  }

  .selection-badge {
    position: absolute;
    top: calc(50% - 14px);
    right: 1px;
    display: grid;
    place-items: center;
    min-width: 12px;
    height: 12px;
    padding: 0 2px;
    box-sizing: border-box;
    border-radius: 6px;
    background: var(--selection-tile-accent, var(--blue-thin-color));
    color: #fff;
    font-size: 9px;
    line-height: 1;
  }

  &.modal-mode {
    --selection-tile-main-padding: 4px 10px;
    --selection-tile-action-width: 35px;

    .text {
      font-size: 16px;
      line-height: 1.2;
    }

    .icon {
      width: 40px;
      height: 40px;
      margin: -3px;
    }

    .subtitle,
    .variant {
      font-size: 13px;
    }
  }
}
</style>
