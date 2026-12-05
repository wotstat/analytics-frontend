<template>
  <RecipeCardLink v-if="activeRecipe"
    class="animated-recipe"
    :recipe-id="activeRecipe.recipeId"
    @mouseenter="pause"
    @mouseleave="resume">
    <div class="metadata">
      <span class="heading">{{ heading }}</span>
      <div class="raid-stats">
        <RaidCountBadge
          class="count"
          :count="raidCount"
          :is-mastered
          v-outcome-tooltip:animatedRecipeCount="outcomeStats" />
        <strong class="mt-font">{{ durationLabel }}</strong>
      </div>
    </div>
    <div class="combination">
      <div v-for="([kind, tag, amount, , , variant], slot) in activeResources"
        :key="slot"
        class="slot">
        <span v-if="slot > 0" class="operator">{{ slot === activeRecipe.ingredients.length ? '=' : '+' }}</span>
        <Transition name="resource">
          <GameResource
            :key="JSON.stringify([kind, tag, amount, variant])"
            class="icon"
            :kind
            :tag
            :variant
            :amount
            show-name-tooltip
            :fallback-label="tag" />
        </Transition>
      </div>
    </div>
  </RecipeCardLink>
</template>

<script setup lang="ts">
import { useIntervalFn } from '@vueuse/core'
import { computed, ref } from 'vue'
import GameResource from '../../resources/GameResource.vue'
import type { RaidRecipe } from '../../utils/recipesQuery'
import RaidCountBadge from '../raidCountBadge/RaidCountBadge.vue'
import { formatRaidDurationRange } from '../utils/recipeFormatting'
import { vOutcomeTooltip } from './tooltips/recipeTooltips'
import RecipeCardLink from './utils/RecipeCardLink.vue'

const props = defineProps<{
  heading: string
  variants: readonly RaidRecipe[]
  minDuration: number
  maxDuration: number
  raidCount: number
  isMastered: boolean
}>()

const frame = ref(0)
const activeRecipe = computed(() => props.variants[frame.value % props.variants.length])
const activeResources = computed(() => {
  const recipe = activeRecipe.value
  if (!recipe) return []
  return [...recipe.ingredients, ...recipe.rewards]
})
const durationLabel = computed(() => formatRaidDurationRange(props.minDuration, props.maxDuration))
const outcomeStats = computed(() => ({
  isMastered: props.isMastered,
  outcomeRaids: props.raidCount,
  totalRaids: props.raidCount,
  hasMultipleOutcomes: false,
}))

const { pause, resume } = useIntervalFn(() => {
  if (props.variants.length > 1) frame.value++
}, 1000)
</script>

<style scoped lang="scss">
.animated-recipe {
  display: flex;
  flex-direction: column;
  container-type: inline-size;
  gap: 8px;
  padding: 12px 14px 14px;
  border-radius: 15px;
  background:
    url('./recipe-pattern.png') center top / 100% auto no-repeat,
    linear-gradient(180deg, #39251de8, #241a16f5);

  .metadata {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    color: #eee0d5;
    font-size: 12px;

    strong {
      font-size: 14px;
    }

    .heading {
      color: #ddd0c5;
    }

    .raid-stats {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 6px;
      margin-inline-start: auto;

      .count {
        cursor: help;
      }
    }
  }

  .combination {
    --slot-gap: 12px;

    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    align-items: center;
    gap: var(--slot-gap);
    flex: 1;
  }

  .slot {
    position: relative;
    display: grid;
    grid-template: minmax(0, 1fr) / min(100%, clamp(68px, 18.5cqw, 100px));
    justify-content: center;
    height: clamp(50px, 14cqw, 75px);
  }

  .operator {
    position: absolute;
    inset-block: 0;
    inset-inline-start: calc(-1 * var(--slot-gap));
    display: grid;
    place-items: center;
    width: var(--slot-gap);
    color: #cdb5a3;
    font-size: 22px;
    font-weight: 700;
    line-height: 1;
  }

  .icon {
    grid-area: 1 / 1;
  }

  .resource-enter-active,
  .resource-leave-active {
    transition: opacity 250ms ease, transform 250ms ease;
  }

  .resource-leave-active {
    pointer-events: none;
  }

  .resource-enter-from {
    opacity: 0;
    transform: translateY(3px);
  }

  .resource-leave-to {
    opacity: 0;
    transform: translateY(-3px);
  }
}
</style>
