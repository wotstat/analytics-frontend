<template>
  <div ref="tooltip" class="results-tooltip" :style="{ maxHeight: `${maxHeight}px` }">
    <div class="heading">
      <h4>Записанные результаты</h4>
      <RaidCountBadge v-bind="raidCount" />
    </div>
    <div class="outcomes nice-scrollbar">
      <table>
        <tbody v-for="{ outcome, rewards } in rows"
          :key="JSON.stringify(outcome.rewards)"
          class="outcome"
          :class="{ current: outcome === current }">
          <tr v-for="(reward, index) in rewards.length ? rewards : [null]" :key="index">
            <td v-if="index === 0"
              class="chance mt-font"
              :rowspan="Math.max(1, rewards.length)">
              {{ formatOutcomeChance(outcome.outcomeRaids, outcome.totalRaids) }}
            </td>
            <td class="icon">
              <GameResource v-if="reward?.hasIcon"
                class="reward-icon"
                :tag="reward.tag"
                :kind="reward.kind"
                :variant="reward.variant"
                hide-vehicle-name />
            </td>
            <td class="name" :class="{ unknown: !reward }">
              {{ reward?.label || 'Награда не распознана' }}
            </td>
            <td class="amount mt-font">{{ reward?.quantity }}</td>
            <td v-if="index === 0"
              class="duration mt-font"
              :rowspan="Math.max(1, rewards.length)">
              {{ formatRaidDuration(outcome.baseDuration) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useElementBounding, useElementSize, useWindowSize } from '@vueuse/core'
import { popoverViewportOffset } from '@/pages/shared/header/useAdditionalHeaderHeight'
import GameResource from '../../../resources/GameResource.vue'
import { formatRecipeResource } from '../../../resources/resourceCatalog'
import type { RaidRecipe } from '../../../utils/recipesQuery'
import RaidCountBadge from '../../raidCountBadge/RaidCountBadge.vue'
import { formatOutcomeChance, formatRaidDuration } from '../../utils/recipeFormatting'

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

const tooltip = useTemplateRef<HTMLElement>('tooltip')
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
    outcome,
    rewards: outcome.rewards.map(formatRecipeResource),
  }))
})
</script>

<style scoped lang="scss">
.results-tooltip {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: max-content;
  max-width: calc(100vw - 24px);
  padding: 7px 6px;
  color: var(--raccoon-text);
  font-size: 12px;
  line-height: 1.25;

  .heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 0 0 5px 5px;

    h4 {
      margin: 0;
      font-weight: 600;
      font-size: 14px;
    }
  }

  .outcomes {
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--raccoon-border) transparent;
  }

  table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    overflow: clip;
  }

  td {
    height: 26px;
    padding: 0;
    vertical-align: middle;
  }

  .outcome:not(.current)+.outcome:not(.current)>tr:first-child>td {
    border-top: 1px solid #e9b38d24;
  }

  .current {
    background: #e9b38d14;

    .chance {
      color: var(--raccoon-accent-text);
    }
  }

  .chance,
  .duration {
    color: var(--raccoon-text-muted);
    font-variant-numeric: tabular-nums;
    text-align: end;
    white-space: nowrap;
  }

  .chance {
    padding-inline: 6px 4px;
    font-size: 14px;
    font-weight: 700;
  }

  .duration {
    padding-inline: 8px 6px;
    font-size: 13px;
  }

  .icon {
    padding-inline-end: 4px;
  }

  .reward-icon {
    width: 26px;
    height: 26px;
    scale: 1.1;
  }

  .name {
    padding-inline-end: 14px;
    overflow-wrap: anywhere;

    &.unknown {
      color: var(--raccoon-text-muted);
    }
  }

  .amount {
    padding-inline-end: 6px;
    font-size: 13px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    text-align: end;
    white-space: nowrap;
  }
}
</style>
