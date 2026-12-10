<template>
  <RecipeResultsTooltipContent
    ref="tooltip"
    title="Записанные результаты"
    :raid-count
    :rows
    :style="{ maxHeight: `${maxHeight}px` }" />
</template>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useElementBounding, useElementSize, useWindowSize } from '@vueuse/core'
import { popoverViewportOffset } from '@/pages/shared/header/useAdditionalHeaderHeight'
import type { RaidRecipe } from '../../../utils/recipesQuery'
import RecipeResultsTooltipContent from '../../utils/RecipeResultsTooltipContent.vue'
import { formatChanceComparison, formatOutcomeChance, formatRaidDuration } from '../../utils/recipeFormatting'

const props = withDefaults(defineProps<{
  anchor: HTMLElement | null
  current?: RaidRecipe
  offset?: number
  outcomes: readonly RaidRecipe[]
  raidCount: {
    count: number
    total?: number
    isMastered: boolean
  }
}>(), { offset: 0 })

const tooltip = useTemplateRef<InstanceType<typeof RecipeResultsTooltipContent>>('tooltip')
const { width: tooltipWidth } = useElementSize(tooltip, undefined, { box: 'border-box' })
const viewport = useWindowSize({ includeScrollbar: false })
const anchor = useElementBounding(() => props.anchor)
anchor.update()

const maxHeight = computed(() => {
  const { top, bottom, left, right } = popoverViewportOffset.value
  const viewportBottom = viewport.height.value - bottom
  const sideSpace = Math.max(anchor.left.value - left, viewport.width.value - right - anchor.right.value)
  const popoverBorder = 2
  const fitsBesideAnchor = tooltipWidth.value > 0 && tooltipWidth.value + popoverBorder + props.offset <= sideSpace
  if (fitsBesideAnchor) return Math.max(0, Math.floor(viewportBottom - top - popoverBorder))

  const verticalSpace = Math.max(anchor.top.value - top, viewportBottom - anchor.bottom.value) - props.offset
  return Math.max(0, Math.floor(verticalSpace - popoverBorder))
})

const rows = computed(() => {
  const { current, outcomes } = props
  const orderedOutcomes = current
    ? [current, ...outcomes.filter(outcome => outcome !== current)]
    : outcomes

  return orderedOutcomes.map(outcome => ({
    key: JSON.stringify(outcome.rewards),
    rewards: outcome.rewards,
    chance: formatOutcomeChance(outcome.chance),
    comparison: outcome.chanceChange ? formatChanceComparison(outcome.chanceChange) : undefined,
    duration: formatRaidDuration(outcome.baseDuration),
    current: outcome === current,
  }))
})
</script>
