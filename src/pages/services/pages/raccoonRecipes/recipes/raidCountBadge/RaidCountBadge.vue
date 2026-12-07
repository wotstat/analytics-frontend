<template>
  <span class="raid-count mt-font">
    <Checkmark v-if="isMastered" class="mastered-mark" />
    <PlayerIcon class="player-icon" />
    <span>
      {{ formatCount(count) }}
      <span v-if="total !== undefined" class="total">из {{ formatCount(total) }}</span>
    </span>
  </span>
</template>

<script lang="ts">
const countFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
})
const exactCountFormatter = new Intl.NumberFormat('ru-RU')
</script>

<script setup lang="ts">
import Checkmark from '@/shared/uiKit/contextMenu/assets/checkmark.bold.svg'
import PlayerIcon from '../utils/player.svg'

const props = defineProps<{
  count: number
  total?: number
  isMastered?: boolean
  exact?: boolean
}>()

function formatCount(count: number) {
  return (props.exact ? exactCountFormatter : countFormatter).format(count)
}
</script>

<style scoped lang="scss">
.raid-count {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 6px;
  border-radius: 5px;
  background: #714b3ba6;
  color: var(--raccoon-text-secondary);
  font-size: 12px;
  font-weight: bold;
  line-height: 1.5;
  white-space: nowrap;

  .total {
    color: var(--raccoon-text-muted);
    font-weight: 500;
  }

  .player-icon {
    width: 11px;
    height: 11px;
  }

  .mastered-mark {
    width: 10px;
    height: 10px;
    fill: var(--raccoon-mastered);
  }
}
</style>
