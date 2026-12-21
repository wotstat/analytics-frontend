<template>
  <div class="recipe-entry">
    <a :href @click="navigate">
      <slot />
    </a>
    <RecipeFavoriteButton :recipe-id />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLink } from 'vue-router'
import { useRecipeLocation } from '../../../utils/recipeUrl'
import RecipeFavoriteButton from '../../favorites/RecipeFavoriteButton.vue'

const props = defineProps<{ recipeId: string }>()
const recipeLocation = useRecipeLocation()
const { href, navigate } = useLink({
  to: computed(() => recipeLocation(props.recipeId)),
})
</script>

<style scoped lang="scss">
@use '../../../utils/theme';
@use './cardLayout' as card;

.recipe-entry {
  position: relative;
  container-type: inline-size;

  > a {
    display: flex;
    flex-direction: column;
    gap: 8px;
    box-sizing: border-box;
    height: 100%;
    padding: card.$padding-top card.$inline-padding card.$padding-bottom;
    border-radius: 15px;
    background:
      url('../recipe-pattern.png') center top / 100% auto no-repeat,
      theme.$card-gradient;
    color: inherit;

    &:focus {
      outline: none;
    }
  }

  &:hover > a {
    box-shadow: inset 0 0 0 1px #e9b38d66;
  }

  .bookmark {
    position: absolute;
    top: 6px;
    right: 6px;
  }

  @media (hover: hover) and (pointer: fine) {
    .bookmark {
      transition: opacity 120ms ease-out 40ms;
    }

    &:not(:hover):has(> .bookmark.empty) {
      --recipe-stats-offset: #{card.$bookmark-space};

      .bookmark {
        opacity: 0;
        pointer-events: none;
        transition: opacity 80ms ease-in;
      }
    }
  }
}
</style>
