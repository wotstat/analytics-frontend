<template>
  <a class="recipe-link" :href @click="navigate">
    <slot />
  </a>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLink, useRoute } from 'vue-router'
import { recipeQueryKey } from '../../../utils/recipeUrl'

const props = defineProps<{ recipeId: string }>()
const route = useRoute()
const { href, navigate } = useLink({
  to: computed(() => ({
    path: route.path,
    query: { ...route.query, [recipeQueryKey]: props.recipeId },
  })),
})
</script>

<style scoped lang="scss">
.recipe-link {
  color: inherit;

  &:focus {
    outline: none;
  }

  &:hover {
    box-shadow: inset 0 0 0 1px #e9b38d66;
  }
}
</style>
