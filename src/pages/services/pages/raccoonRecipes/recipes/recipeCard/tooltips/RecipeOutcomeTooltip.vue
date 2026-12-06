<template>
  <div class="text-tooltip outcome-tooltip">
    <strong v-if="isMastered" class="mastered">
      <Checkmark />
      Освоенный рецепт
    </strong>
    <dl class="stats" v-if="hasMultipleOutcomes">
      <dt>Походов с этим <b>результатом</b></dt>
      <dd class="mt-font">{{ outcomeRaids.toLocaleString('ru-RU') }}</dd>
      <dt>Всего с этими ингредиентами</dt>
      <dd class="mt-font">{{ totalRaids.toLocaleString('ru-RU') }}</dd>
    </dl>
    <dl class="stats" v-else>
      <dt>Походов с этим рецептом</dt>
      <dd class="mt-font">{{ totalRaids.toLocaleString('ru-RU') }}</dd>
    </dl>
  </div>
</template>

<script setup lang="ts">
import Checkmark from '@/shared/uiKit/contextMenu/assets/checkmark.bold.svg'

defineProps<{
  isMastered: boolean
  outcomeRaids: number
  totalRaids: number
  hasMultipleOutcomes: boolean
}>()
</script>

<style scoped lang="scss">
.outcome-tooltip {
  padding: 8px 10px;
  font-size: 13px;

  .mastered {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 700;
    margin-bottom: 2px;

    svg {
      color: var(--raccoon-mastered);
      width: 12px;
      height: 12px;
      fill: currentColor;
      margin: -5px 0;
    }
  }

  .stats {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px 12px;
    margin: 0;

    dt {
      color: var(--raccoon-text-muted);
    }

    dd {
      margin: 0;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      text-align: end;
    }
  }
}
</style>
