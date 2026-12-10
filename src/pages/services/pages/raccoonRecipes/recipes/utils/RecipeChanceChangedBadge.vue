<template>
  <span
    class="change-indicator"
    v-chance-change-tooltip:recipeChanceChanged="icon">
    <span
      ref="icon"
      class="chance-changed mt-font"
      :class="{ possible: !confirmed }">
      <img v-if="confirmed" src="./raid-warning.png" alt="">
      <template v-else>?</template>
    </span>
    <span v-if="showLabel" class="change-status mt-font" :class="{ confirmed }">
      {{ confirmed ? 'Рецепт изменён' : 'Возможное изменение' }}
    </span>
  </span>

  <DefineChanceChangeTooltip
    class="raccoon-recipes-tooltip"
    :arrow-size="7"
    :offset="7"
    :placement="['top-float', 'bottom-float']"
    :viewport-offset="popoverViewportOffset">
    <div v-if="isDecemberRebalance" class="text-tooltip rebalance-tooltip">
      <strong>Ребаланс рецептов енота</strong>
      <p>Текущие шансы рассчитаны по походам с {{ changeDate }}.</p>
      <a
        :href="decemberRecipeRebalance.statementUrl"
        target="_blank"
        rel="noopener noreferrer">Официальное сообщение «Мира танков»</a>
    </div>
    <TextTooltip v-else :text="tooltipText" />
  </DefineChanceChangeTooltip>
</template>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { popoverViewportOffset } from '@/pages/shared/header/useAdditionalHeaderHeight'
import TextTooltip from '@/shared/uiKit/tooltip/textTooltip/TextTooltip.vue'
import { defineTooltip } from '@/shared/uiKit/tooltip/tooltip'
import { decemberRecipeRebalance } from '../../utils/recipeRebalance'
import { formatChanceChangeDate } from './recipeFormatting'

const props = defineProps<{ changedAt: number, confirmed: boolean, showLabel?: boolean }>()
const icon = useTemplateRef<HTMLElement>('icon')
const { DefineTooltip: DefineChanceChangeTooltip, vTooltipTarget: vChanceChangeTooltip } = defineTooltip(
  { interactive: true }, (target: HTMLElement | null) => ({ target }),
)
const isDecemberRebalance = computed(() => props.confirmed && props.changedAt === decemberRecipeRebalance.changedAt)
const changeDate = computed(() => formatChanceChangeDate(props.changedAt, props.confirmed))
const tooltipText = computed(() => props.confirmed
  ? `Подтверждённое изменение. Текущие шансы рассчитаны по походам с ${changeDate.value}.`
  : `Возможное изменение около ${changeDate.value}. Дата определена по статистике походов.`)
</script>

<style scoped lang="scss">
.change-indicator {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  cursor: help;
}

.chance-changed {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 20px;
  height: 20px;

  img {
    width: 100%;
    height: auto;
    scale: 1.2;
    pointer-events: none;
  }

  &.possible {
    box-sizing: border-box;
    border: 1px solid #ffba52;
    border-radius: 50%;
    background: #472c19;
    color: #ffce88;
    font-size: 15px;
    font-weight: 800;
    line-height: 1;
  }
}

.change-status {
  color: var(--raccoon-accent-text);
  font-size: 14px;
  white-space: nowrap;

  &.confirmed {
    color: #ff892e;
  }
}

.rebalance-tooltip {
  display: grid;
  gap: 5px;
  padding: 6px 8px;
  font-size: 14px;

  p {
    margin: 0;
  }

  a {
    justify-self: start;
    color: var(--raccoon-accent-text);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
}
</style>
