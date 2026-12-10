<template>
  <td class="comparison-chance mt-font" :rowspan>{{ comparison.before }}</td>
  <td class="comparison-chance transition" :rowspan>
    <LongArrowRight class="next-arrow" />
  </td>
  <td class="comparison-chance after mt-font" :rowspan>{{ comparison.after }}</td>
  <td class="comparison-chance change mt-font" :rowspan>
    <span v-if="comparison.delta !== undefined" class="change-value">
      <RecipeChanceDelta :value="comparison.delta" />
    </span>
  </td>
</template>

<script setup lang="ts">
import LongArrowRight from './long-arrow-right.svg'
import RecipeChanceDelta from './RecipeChanceDelta.vue'
import type { formatChanceComparison } from './recipeFormatting'

defineProps<{
  comparison: ReturnType<typeof formatChanceComparison>
  rowspan?: number
}>()
</script>

<style scoped lang="scss">
.comparison-chance {
  padding-block: var(--recipe-comparison-padding-block, 0);
  padding-inline: var(--recipe-comparison-start-padding, 6px) 4px;
  color: var(--recipe-comparison-accent, var(--raccoon-text-muted));
  font-size: 14px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  text-align: end;
  vertical-align: middle;
  white-space: nowrap;

  &.transition {
    padding-inline: 0;

    .next-arrow {
      display: block;
      inline-size: .8em;
      block-size: .8em;
    }
  }

  &.after {
    padding-inline: 6px 0;
    color: var(--recipe-comparison-accent, var(--raccoon-text));
  }

  &.change {
    padding-inline: 4px 6px;

    .change-value {
      display: grid;
      grid-template-columns: .65em 1fr;
      column-gap: 3px;
    }
  }
}
</style>
