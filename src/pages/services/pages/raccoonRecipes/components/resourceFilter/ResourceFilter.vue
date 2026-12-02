<template>
  <div class="resource-filter" lang="ru">
    <div class="heading">
      <h2>{{ heading }}</h2>
      <slot />
    </div>

    <div class="options">
      <button v-for="option in options"
        :key="option.key"
        type="button"
        class="option"
        :class="{ selected: selected.has(option.key) }"
        v-tooltip:recipeResource="option.label"
        @click="toggleOption(option.key)">
        <GameResource
          :tag="option.tag"
          :kind="option.kind"
          :variant="option.variant"
          :fallback-label="showNames ? option.label : undefined" />
        <img v-if="selected.has(option.key)"
          :src="SelectionCheck"
          class="checkmark"
          alt="">
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import GameResource from '../gameResource/GameResource.vue'
import type { ResourceFilterOption } from '../gameResource/resourceCatalog'
import SelectionCheck from './selection-check.png'

defineProps<{
  heading: string
  options: readonly ResourceFilterOption[]
  showNames?: boolean
}>()

const selected = defineModel<Set<string>>({ required: true })

function toggleOption(key: string) {
  const selection = new Set(selected.value)
  if (!selection.delete(key)) selection.add(key)
  selected.value = selection
}
</script>

<style scoped lang="scss">
.resource-filter {
  min-width: 0;

  .heading {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;

    h2 {
      margin: 0;
      font-size: 17px;
    }
  }

  .options {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(clamp(60px, 8cqw, 96px), 1fr));
    gap: 12px 6px;

    .option {
      position: relative;
      aspect-ratio: 1;
      min-width: 0;
      border: 2px solid transparent;
      border-radius: 15px;
      background-color: #1b1411a6;
      transition: background-color 0.2s ease;

      &::before {
        content: '';
        position: absolute;
        inset: -2px;
        padding: 2px;
        border-radius: inherit;
        background: linear-gradient(160deg, #e9b38db9, #5a240b);
        mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        mask-composite: exclude;
        pointer-events: none;
      }

      &:hover {
        background-color: #542d1b32;
      }

      &.selected {
        background-color: #542d1ba6;
      }

      .checkmark {
        position: absolute;
        bottom: -1px;
        left: 50%;
        width: 18px;
        height: 18px;
        transform: translate(-50%, 50%);
        pointer-events: none;
        user-select: none;
        filter: drop-shadow(0 0px 5px #0ca40c) drop-shadow(0 0px 2px #060d06);
      }
    }
  }
}
</style>
