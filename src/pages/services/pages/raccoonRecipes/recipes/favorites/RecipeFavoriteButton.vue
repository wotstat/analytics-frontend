<template>
  <button v-if="favorites"
    type="button"
    class="bookmark"
    :class="state"
    v-tooltip:recipeBookmark="{ text: labels[state], class: 'raccoon-recipes-tooltip' }"
    @click="toggle">
    <BookmarkIcon />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { closeTooltip } from '@/shared/uiKit/tooltip/tooltip'
import BookmarkIcon from '../utils/bookmark.svg'
import { useRecipeFavorites } from './useRecipeFavorites'

const props = defineProps<{ recipeId: string }>()
const favorites = useRecipeFavorites()
const state = computed(() => favorites?.state(props.recipeId) ?? 'empty')

const labels = {
  empty: 'Добавить в избранное',
  saved: 'Убрать из избранного',
  removed: 'Вернуть в избранное',
}

function toggle() {
  closeTooltip('recipeBookmark')
  favorites?.toggle(props.recipeId)
}
</script>

<style scoped lang="scss">
.bookmark {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 7px;
  color: var(--raccoon-text-muted);

  svg {
    width: 14px;
    fill: transparent;
  }

  &.saved {
    color: var(--raccoon-bookmark);

    svg {
      fill: currentColor;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      background: #e9b38d1a;
      color: #ffcf8a;
    }
  }
}
</style>
