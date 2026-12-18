<template>
  <div ref="filterRow" class="recipe-filter">
    <template v-for="(slot, index) in slots" :key="index">
      <svg v-if="index === rewardSlot"
        class="operator"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="2.25"
        stroke-linecap="square">
        <path d="M3 5h10M3 11h10" />
      </svg>
      <IngredientPlus v-else-if="index > 0" class="operator" />
      <div class="slot-container">
        <button
          class="slot"
          :class="{
            result: index === rewardSlot,
            active: open && activeSlot === index,
            filled: slot.preview.length > 0,
          }"
          type="button"
          @click="toggleSlot(index, $event)">
          <svg v-if="slot.preview.length === 0"
            class="add"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.25"
            stroke-linecap="square">
            <path d="M12 4v16M4 12h16" />
          </svg>
          <span v-else class="selection" :class="{ multiple: slot.compact }">
            <span v-for="option in slot.preview.slice(0, previewLimit)"
              :key="option.key"
              class="preview">
              <GameResource
                :tag="option.resource.tag"
                :kind="option.resource.kind"
                :variant="option.resource.variant"
                :amount="option.amount"
                :quantity-label="option.quantityLabel"
                :center-quantity="option.centerQuantity"
                :center-picture="index !== rewardSlot"
                :hide-vehicle-name="slot.compact"
                :show-name-tooltip="Boolean(option.resource.description)"
                :fallback-label="option.resource.label" />
              <CrossIcon v-if="option.excluded" class="exclusion-mark" />
            </span>
          </span>
          <span v-if="slot.preview.length > previewLimit" class="additional">
            Ещё {{ slot.preview.length - previewLimit }}
          </span>
        </button>
        <ToolbarButton v-if="slot.value.size > 0"
          class="reset"
          variant="round"
          :icon="ResetIcon"
          v-tooltip:recipeFilterSlotReset="{ text: 'Сбросить выбор', class: 'raccoon-recipes-tooltip' }"
          @click="clearSlot(index)" />
      </div>
    </template>
  </div>

  <ResponsivePanelPopover
    v-model="open"
    class="recipe-filter-panel deep-nice-scrollbar-transparent"
    :target
    :width="600"
    :placement="['bottom-start', 'top-start']">
    <template #header="{ isModal }">
      <div class="recipe-filter-header" :class="{ 'panel-header': !isModal }">
        <h2 class="panel-header-title">{{ activeTitle }}</h2>
        <ToolbarButton
          variant="round"
          :icon="ResetIcon"
          :disabled="activeSelection.size === 0"
          v-tooltip:recipeFilterReset="{ text: 'Сбросить выбор', class: 'raccoon-recipes-tooltip' }"
          @click="clearSlot(activeSlot)" />
        <span v-if="!isModal" class="modifier-hint">Alt + клик — исключить</span>
        <SearchLine :key="activeSlot" v-model="search" autofocus class="search-line" />
      </div>
    </template>

    <div :key="activeSlot" ref="choices" class="recipe-filter-choices">
      <p v-if="activeOptions.size === 0" class="panel-note">{{ emptyRewardsLabel }}</p>
      <p v-else-if="visibleSections.length === 0" class="panel-note">Ничего не найдено</p>
      <section v-for="section in visibleSections" :key="section.key" class="choice divider">
        <h3 class="resource-name">{{ section.label }}</h3>
        <div class="tiles">
          <button v-for="{ resource, tile } in section.tiles"
            :key="tile.key"
            class="tile"
            :class="{ selected: tileSelected(tile, resource) || tileSelected(tile, resource, true) }"
            type="button"
            v-resource-tooltip:recipeFilterResource="{
              label: resource.label,
              description: resource.description,
              disabled: !section.grouped && !resource.description,
            }"
            @click="toggleTile(tile, resource, $event.altKey)">
            <GameResource
              :tag="resource.tag"
              :kind="resource.kind"
              :variant="resource.variant"
              :amount="tile.amount"
              :quantity-label="tile.quantityLabel"
              :center-quantity="tile.amount === undefined"
              :center-picture="activeSlot !== rewardSlot"
              :fallback-label="resource.label" />
            <CrossIcon v-if="tileSelected(tile, resource, true)" class="exclusion-mark" />
            <img v-else-if="tileSelected(tile, resource)"
              :src="SelectionCheck"
              class="checkmark"
              alt="">
          </button>
        </div>
      </section>
    </div>
  </ResponsivePanelPopover>
</template>

<script setup lang="ts">
import { onKeyDown } from '@vueuse/core'
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import ResetIcon from '@/assets/icons/reset.svg'
import CrossIcon from '@/assets/icons/x.svg'
import SearchLine from '@/shared/game/components/selectors/components/searchLine/SearchLine.vue'
import ResponsivePanelPopover from '@/shared/ui/popover/ResponsivePanelPopover.vue'
import ToolbarButton from '@/shared/ui/toolbarButton/ToolbarButton.vue'
import { filterOptionKey, splitFilterOptionKey } from '../utils/resourceSelection'
import type { IngredientSlots } from './matchIngredients'
import {
  filterOptionSections, getFilterOption, quantityLabel,
  type FilterResource, type FilterResourceTile, type RecipeFilterOptions,
} from './recipeFilterOptions'
import GameResource from '../resources/GameResource.vue'
import { vResourceTooltip } from '../resources/tooltip/resourceTooltip'
import IngredientPlus from '../utils/ingredient-plus.svg'
import SelectionCheck from './selection-check.png'

const props = defineProps<{
  ingredientOptions: RecipeFilterOptions
  rewardOptions?: RecipeFilterOptions
  emptyRewardsLabel?: string
}>()
const ingredients = defineModel<IngredientSlots>('ingredients', { required: true })
const rewards = defineModel<Set<string>>('rewards', { default: () => new Set<string>() })
const emit = defineEmits<{ slotClick: [] }>()

const previewLimit = 4
const rewardSlot = 3
const activeSlot = ref(0)
const target = shallowRef<HTMLButtonElement | null>(null)
const open = ref(false)
const search = ref('')
const filterRow = useTemplateRef<HTMLDivElement>('filterRow')
const choices = useTemplateRef<HTMLDivElement>('choices')
const activeSelection = computed(() => slots.value[activeSlot.value].value)
const activeOptions = computed(() => slots.value[activeSlot.value].options)
const activeTitle = computed(() => activeSlot.value === rewardSlot ? 'Результат' : `Ингредиент ${activeSlot.value + 1}`)
const visibleSections = computed(() => filterOptionSections(activeOptions.value, search.value))

const slots = computed(() => {
  const result = ingredients.value.map(value => createSlot(value, props.ingredientOptions))
  if (props.rewardOptions) result.push(createSlot(rewards.value, props.rewardOptions))
  return result
})

function createSlot(value: Set<string>, options: RecipeFilterOptions) {
  const selected = [...value]
    .map(key => getFilterOption(options, key))
    .filter(option => option !== undefined)
    .filter(({ amount, resource, excluded }) => amount === undefined || !value.has(filterOptionKey(resource.id, undefined, excluded)))

  const compact = selected.length > 1
  const preview = selected.map(({ key, resource, amount, excluded }) => {
    const [tile] = resource.tiles
    const multipleAmounts = resource.tiles.length > 1
    const tileLabel = multipleAmounts ? undefined : tile.quantityLabel
    const showQuantityLabel = multipleAmounts && (compact || amount !== undefined)
    return {
      key,
      resource,
      excluded,
      amount: multipleAmounts ? undefined : tile.amount,
      quantityLabel: showQuantityLabel ? quantityLabel(amount, resource, compact) : tileLabel,
      centerQuantity: amount === undefined && (multipleAmounts || tileLabel !== undefined),
    }
  })

  return { options, value, preview, compact }
}

watch([activeSlot, search], () => {
  const scroll = choices.value?.parentElement
  if (scroll) scroll.scrollTop = 0
}, { flush: 'post' })

onKeyDown('Tab', event => {
  if (!open.value || !filterRow.value?.isConnected || event.defaultPrevented) return
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return

  const index = (activeSlot.value + 1) % slots.value.length
  const button = filterRow.value.querySelectorAll<HTMLButtonElement>('.slot')[index]
  if (!button) return

  event.preventDefault()
  openSlot(index, button)
})

function toggleSlot(index: number, event: MouseEvent) {
  if (open.value && activeSlot.value === index) open.value = false
  else openSlot(index, event.currentTarget as HTMLButtonElement)
  emit('slotClick')
}

function openSlot(index: number, button: HTMLButtonElement) {
  search.value = ''
  activeSlot.value = index
  target.value = button
  open.value = true
}

function updateSelection(index: number, selection: Set<string>) {
  if (index === rewardSlot) {
    rewards.value = selection
    return
  }
  const next: IngredientSlots = [...ingredients.value]
  next[index] = selection
  ingredients.value = next
}

function clearSlot(index: number) {
  updateSelection(index, new Set())
}

function tileSelected({ amount }: FilterResourceTile, { id, amounts }: FilterResource, excluded = false) {
  const selection = activeSelection.value
  if (selection.has(filterOptionKey(id, undefined, excluded))) return amount === undefined || amounts.length <= 1
  return selection.has(filterOptionKey(id, amount, excluded))
}

function toggleTile(tile: FilterResourceTile, resource: FilterResource, excluded: boolean) {
  const { id, groupId } = resource
  const { amount } = tile
  const selection = new Set(activeSelection.value)
  const shouldDeselect = tileSelected(tile, resource, true) || (!excluded && tileSelected(tile, resource))
  const clearResource = amount === undefined || selection.has(id) || selection.has(filterOptionKey(id, undefined, true))
  const clearGroup = groupId !== undefined && (id === groupId
    || selection.has(groupId) || selection.has(filterOptionKey(groupId, undefined, true)))

  selection.delete(tile.key)
  selection.delete(filterOptionKey(id, amount, true))
  if (clearResource || clearGroup) {
    for (const key of selection) {
      const optionId = splitFilterOptionKey(key).id
      if (optionId === id || (clearGroup && activeOptions.value.get(optionId)?.groupId === groupId)) selection.delete(key)
    }
  }

  if (!shouldDeselect) selection.add(filterOptionKey(id, amount, excluded))
  updateSelection(activeSlot.value, selection)
}
</script>

<style scoped lang="scss">
@use '../utils/theme';
@use '../utils/layout';

.recipe-filter {
  --operator-width: 10px;

  display: grid;
  grid-column: 1;
  // Сохраняем размер ячеек каталога, даже когда нет фильтра награды.
  grid-template-columns: repeat(3, minmax(0, 1fr) var(--operator-width)) minmax(0, 1fr);
  align-items: center;
  gap: 3px;
  width: 100%;
  max-width: 624px;

  .operator {
    width: 100%;
    aspect-ratio: 1;
    color: var(--raccoon-text-muted);
  }

  .slot-container {
    position: relative;
    min-width: 0;

    .reset {
      position: absolute;
      z-index: 2;
      top: 6px;
      right: 6px;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.15s ease, visibility 0.15s;
    }

    @media (hover: hover) {
      &:hover>.reset {
        opacity: 1;
        visibility: visible;
      }
    }
  }

  .slot {
    position: relative;
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    place-items: stretch;
    width: 100%;
    aspect-ratio: 1;
    padding: 3px;
    border-radius: 13%;
    background: linear-gradient(rgb(22 12 8 / 60%) 49%,
        rgb(19 10 7 / 63.5%) 64%,
        rgb(16 9 6 / 67.5%) 82%,
        rgb(13 7 6 / 72%));
    color: var(--raccoon-text);
    transition: box-shadow 0.22s ease;

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      padding: 1px;
      border-radius: inherit;
      background: linear-gradient(#986d52, #531d05);
      mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
      mask-composite: exclude;
      pointer-events: none;
      transition: filter 0.22s ease;
    }

    &.result {
      color: #ffd49c;

      &::before {
        background: linear-gradient(#cc975e, #995b2f);
      }
    }

    &.filled::before {
      filter: brightness(1.2);
    }

    &:hover,
    &.active {
      $glow: #eaa16130;

      box-shadow: inset 0 0 22px $glow, 0 0 16px $glow;

      &::before {
        filter: brightness(1.45);
      }

      .add {
        scale: 1.08;
      }
    }

    .add {
      place-self: center;
      width: 18px;
      aspect-ratio: 1;
      color: #d7ad88;
      transition: scale 0.22s ease;
    }

    &.result .add {
      color: inherit;
    }

    .selection {
      display: grid;
      grid-template: minmax(0, 1fr) / minmax(0, 1fr);
      min-height: 0;
      gap: 2px;

      :deep(.quantity) {
        text-wrap: nowrap;
      }

      &.multiple {
        grid-template: repeat(2, minmax(0, 1fr)) / repeat(2, minmax(0, 1fr));
      }

      .preview {
        position: relative;
        overflow: hidden;

        &:has(.exclusion-mark) :deep(.quantity) {
          translate: 0 -4px;
        }
      }

      &:not(.multiple) .preview {
        --resource-picture-offset: -8%;
        --resource-quantity-font-size: 13px;
        --resource-quantity-margin-bottom: 8%;

        overflow: visible;

        > :deep(.resource) {
          overflow: hidden;
        }

        .exclusion-mark {
          width: 16px;
          height: auto;
          transform: translate(-50%, 25%);
        }

        :deep(.picture:not(:has(.equipment-filter-icon))) {
          scale: 1.2;
        }

        :deep(:is(.quantity, .vehicle-name)) {
          text-shadow: 0 1px 3px theme.$text-shadow, 0 2px 6px theme.$text-shadow;
        }
      }

      &.multiple .preview {
        --resource-quantity-font-size: 8px;
        --resource-quantity-margin-bottom: 10%;

        border-radius: 14%;
        background: #e9b38d17;
      }
    }

    .additional {
      position: absolute;
      top: calc(100% + 3px);
      justify-self: center;
      color: var(--raccoon-text-muted);
      font-size: 9px;
      white-space: nowrap;
    }
  }

  @media (min-width: 480px) {
    --operator-width: 13px;
    gap: 5px;

    .slot {
      padding: 4px;

      .add {
        width: 24px;
      }

      .selection:not(.multiple) .preview .exclusion-mark {
        width: 20px;
      }
    }
  }

  @media (min-width: layout.$two-column-layout) {
    --operator-width: 16px;
    gap: 8px;

    .slot {
      padding: 6px;

      &::before {
        padding: 2px;
      }

      .add {
        width: 34px;
      }

      .selection:not(.multiple) .preview {
        --resource-quantity-font-size: 16px;
      }

      .selection.multiple .preview {
        --resource-quantity-font-size: 11px;
      }

      .additional {
        font-size: 11px;
      }
    }
  }
}

.exclusion-mark {
  position: absolute;
  z-index: 2;
  bottom: 0;
  left: 50%;
  width: 14px;
  height: 14px;
  transform: translateX(-50%);
  fill: #ff887b;
  filter: drop-shadow(0 0 4px #b83124) drop-shadow(0 0 2px #200907);
  pointer-events: none;
}

.recipe-filter-header {
  display: flex;
  align-items: center;
  gap: 8px;

  .panel-header-title {
    flex: none;
    white-space: nowrap;
  }

  .modifier-hint {
    color: var(--raccoon-text-muted);
    font-size: 12px;
    white-space: nowrap;
  }

  .search-line {
    flex: 0 1 260px;
    min-width: 0;
    margin-left: auto;
  }
}

.recipe-filter-choices {
  color: var(--raccoon-text);

  .choice {
    padding-block: 8px 14px;
    border-bottom-width: 1px;
    border-bottom-style: solid;

    &:first-child {
      padding-top: 0;
    }

    &:last-child {
      padding-bottom: 0;
      border-bottom-width: 0;
    }
  }

  .resource-name {
    margin: 0 0 7px;
    color: var(--raccoon-text-muted);
    font-size: 13px;
    font-weight: 500;
    overflow-wrap: anywhere;
  }

  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(58px, 1fr));
    gap: 12px 8px;

    .tile {
      --resource-quantity-font-size: 14px;
      --resource-quantity-margin-bottom: 4%;

      position: relative;
      display: grid;
      grid-template: minmax(0, 1fr) / minmax(0, 1fr);
      min-width: 0;
      aspect-ratio: 1;
      padding: 3px;
      border-radius: 8px;
      background: #1b1411a6;
      text-wrap: nowrap;
      transition: background-color 0.2s ease;

      &::before {
        content: '';
        position: absolute;
        inset: 0;
        padding: 1px;
        border-radius: inherit;
        background: linear-gradient(160deg, #e9b38db9, #5a240b);
        mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        mask-composite: exclude;
        pointer-events: none;
      }

      &:hover {
        background-color: #542d1b70;
      }

      &.selected {
        background-color: #70452fa6;
      }

      .checkmark {
        position: absolute;
        z-index: 2;
        bottom: 0;
        left: 50%;
        width: 13px;
        height: 13px;
        transform: translate(-50%, 50%);
        pointer-events: none;
        user-select: none;
        filter: drop-shadow(0 0 5px #0ca40c) drop-shadow(0 0 2px #060d06);
      }

      .exclusion-mark {
        transform: translate(-50%, 50%);
      }
    }
  }
}
</style>

<style lang="scss">
@use '../utils/theme';

.recipe-filter-panel {
  $background: #302019;

  @include theme.palette;

  --popover-background-color: #{$background};
  --popover-border-color: var(--raccoon-border);

  &.modal-window.responsive-panel-popup>.modal {
    background-color: $background;
    border-color: var(--raccoon-border);
  }
}
</style>
