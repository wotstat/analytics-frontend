<template>
  <button
    ref="target"
    class="discovery"
    type="button"
    :disabled="!index.size"
    @click="open = !open">
    <span class="metrics">
      <strong>
        <span v-for="{ type, value } in percent.formatToParts(index.size / total)"
          :key="type"
          :class="{ fraction: type === 'decimal' || type === 'fraction' }">{{ value }}</span>
      </strong>
      <span class="count">
        Уже открыто <b>{{ number.format(index.size) }}</b> из {{ number.format(total) }} рецептов
      </span>
      <span class="gain"><b>+{{ number.format(history.recent) }}</b> за 24 ч</span>
    </span>
    <span class="track">
      <span class="fill" :style="{ width: index.size / total * 100 + '%' }" />
    </span>
    <span class="caption">
      <span v-if="remaining">
        До {{ milestone }}% ещё <b>{{ number.format(remaining) }}</b>
        {{ countLocalize(remaining, 'рецепт', 'рецепта', 'рецептов') }}
      </span>
      <span v-else>Все рецепты открыты!</span>
      <span class="link">
        <svg viewBox="0 0 16 16" fill="currentColor">
          <rect x="1" y="9" width="3" height="6" rx="1" />
          <rect x="6" y="5" width="3" height="10" rx="1" />
          <rect x="11" y="1" width="3" height="14" rx="1" />
        </svg>
        По дням
        <DropdownArrow :expanded="open" />
      </span>
    </span>
  </button>

  <ResponsivePanelPopover
    v-model="open"
    :target
    class="recipe-discoveries-panel"
    :width="480"
    :placement="['bottom-end', 'top-end']">
    <template #header>
      <h2 class="panel-header-title">Новые рецепты по дням</h2>
    </template>
    <div class="history">
      <DiscoveryChart :days="history.days" />
    </div>
  </ResponsivePanelPopover>
</template>

<script setup lang="ts">
import { computed, onDeactivated, ref, useTemplateRef } from 'vue'
import { countLocalize } from '@/shared/i18n/i18n'
import { DAY } from '@/shared/ui/chart/timeSeries/utils/timeSeriesTime'
import ResponsivePanelPopover from '@/shared/ui/popover/ResponsivePanelPopover.vue'
import DropdownArrow from '@/shared/uiKit/dropdown/DropdownArrow.vue'
import type { Index } from '../utils/catalog'
import DiscoveryChart from './DiscoveryChart.vue'

const props = defineProps<{ index: Index, total: number }>()
const open = ref(false)
const target = useTemplateRef('target')
const number = new Intl.NumberFormat('ru-RU')
const percent = new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 2, roundingMode: 'trunc' })

const milestoneStep = 5
const milestone = computed(() => {
  const completed = Math.floor(props.index.size * 100 / (props.total * milestoneStep))
  return Math.min(100, (completed + 1) * milestoneStep)
})
const remaining = computed(() => Math.ceil(props.total * milestone.value / 100) - props.index.size)

function moscowDay(seconds: number) {
  return Math.floor((seconds + 3 * 3600) / DAY)
}

const history = computed(() => {
  const now = Math.floor(Date.now() / 1000)
  const today = moscowDay(now)
  const counts = new Map<number, number>()
  let first = today
  let recent = 0

  for (const { firstSeen } of props.index.values()) {
    const day = moscowDay(firstSeen)
    if (firstSeen > now - DAY && firstSeen <= now) recent++
    counts.set(day, (counts.get(day) ?? 0) + 1)
    first = Math.min(first, day)
  }

  const days = []
  let total = props.index.size
  for (let day = today; day >= Math.max(first, today - 29); day--) {
    const count = counts.get(day) ?? 0
    days.push({ date: day * DAY * 1000, count, total })
    total -= count
  }

  return { recent, days: days.reverse() }
})

onDeactivated(() => { open.value = false })
</script>

<style scoped lang="scss">
.discovery {
  display: grid;
  width: 100%;
  max-width: 624px;
  margin-bottom: 16px;
  gap: 8px;
  color: var(--raccoon-text-muted);
  font-size: 14px;
  text-align: left;
  font-variant-numeric: tabular-nums;
  container-type: inline-size;

  b {
    color: var(--raccoon-text);
  }

  &:disabled {
    cursor: default;

    .metrics>*,
    .caption> :first-child {
      color: transparent;
      background: #e9b38d26;
      border-radius: 5px;

      b {
        color: transparent;
      }
    }

    .link {
      opacity: 0.5;
    }
  }

  &:enabled:hover .link {
    color: var(--raccoon-text);
  }

  &:hover .fill {
    filter: brightness(1.1);
  }
}

.metrics,
.caption,
.link {
  display: flex;
  align-items: center;
  gap: 8px;
}

.metrics {
  gap: 12px;
  align-items: baseline;

  strong {
    color: #ffce8b;
    font-size: 30px;
    line-height: 1.1;
    letter-spacing: -0.035em;

    .fraction {
      font-size: 0.8em;
    }
  }
}

.gain {
  margin-left: auto;
  white-space: nowrap;

  b {
    font-size: 17px;
    color: var(--raccoon-mastered);
  }
}

.track {
  position: relative;
  height: 10px;
  background: #59473e;
  border-radius: 5px;
  overflow: hidden;

  &::after {
    content: '';
    position: absolute;
    inset: 0 -2px 0 0;
    background: repeating-linear-gradient(to right, transparent 0 calc(25% - 2px), #291c16 calc(25% - 2px) 25%);
  }
}

.fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #ce8043, #ffd48f);
}

.caption {
  justify-content: space-between;
  font-size: 13px;
}

.link {
  gap: 5px;
  color: var(--raccoon-accent-text);
  white-space: nowrap;

  svg {
    width: 14px;
    height: 14px;
  }
}

@container (width < 600px) {
  .metrics {
    flex-wrap: wrap;
    gap: 4px 8px;
  }

  .count {
    order: 1;
    width: 100%;
    font-size: clamp(12px, 4.2cqi, 14px);
  }

  .caption {
    font-size: 12px;
  }
}

.history {
  color: var(--raccoon-text-muted);
}
</style>

<style lang="scss">
@use '../../utils/theme';

.recipe-discoveries-panel {
  @include theme.palette;

  --popover-background-color: #38241b;
  --popover-border-color: var(--raccoon-border);
  color: var(--raccoon-text);

  .panel-header-title {
    color: theme.$title;
  }

  .panel-popover>.panel-header-title {
    margin: 0;
    padding: 14px 14px 0;
    font-size: 17px;
  }

  .popover-background,
  &.modal-window.responsive-panel-popup>.modal {
    position: relative;
    isolation: isolate;
    overflow: clip;
    background: var(--popover-background-color);
    border-color: var(--popover-border-color);

    &::before {
      content: '';
      position: absolute;
      inset: -8px;
      z-index: -1;
      background:
        linear-gradient(180deg, #452c1eb3, #2d1e17f2 72%, #281914),
        url('../../background/raid.webp') 30% center / cover no-repeat;
      filter: blur(4px);
    }
  }
}
</style>
