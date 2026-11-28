<template>
  <ToolbarButton v-if="options.length"
    :icon="LineChartIcon"
    variant="accent"
    :active="split !== null"
    v-tooltip="'Разбить историю'"
    @click="openMenu" />
</template>

<script setup lang="ts" generic="Split extends string">
import { computed, onBeforeUnmount, watch } from 'vue'
import ToolbarButton from '@/shared/ui/toolbarButton/ToolbarButton.vue'
import { closeContextMenu, isContextMenuOpen } from '@/shared/uiKit/contextMenu/createContextMenu'
import { checkboxItem, separator, simpleContextMenu } from '@/shared/uiKit/contextMenu/simpleContextMenu'
import LineChartIcon from './line-chart.svg'

const props = defineProps<{ options: readonly { value: Split, label: string }[] }>()
const split = defineModel<Split | null>({ required: true })
let menuId = -1

function closeMenu() {
  closeContextMenu(menuId)
}

function select(value: Split | null) {
  split.value = value
  closeMenu()
}

function openMenu(event: MouseEvent) {
  if (isContextMenuOpen(menuId)) {
    closeMenu()
    return
  }

  const target = event.currentTarget as HTMLElement
  const { id } = simpleContextMenu({
    position: target.getBoundingClientRect(),
    alignX: 'right',
    alignY: 'bottom',
    closeOnScroll: true,
    closeOnAction: false,
  }, [
    checkboxItem('Без разбиения', { value: computed(() => split.value === null), toggle: () => select(null) }),
    separator,
    ...props.options.map(option => checkboxItem(option.label, {
      value: computed(() => split.value === option.value),
      toggle: () => select(option.value),
    })),
  ])
  menuId = id
}

watch(() => props.options, closeMenu)
onBeforeUnmount(closeMenu)
</script>
