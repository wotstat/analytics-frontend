<template>
  <TimeSeriesPanel
    class="outcome-chart"
    :chart
    :legend
    :has-values="hasValues"
    :format-value="formatChance"
    tooltip-class="raccoon-recipes-tooltip"
    :show-legend="false">
    <template v-if="hasData" #details>
      <Legend
        class="outcome-legend"
        :legend
        :highlightable="legend.items.value.length > 1"
        :marker-style="markerStyle"
        toggleable>
        <template #label="{ item }">
          <RecipeRewardList
            class="rewards"
            :rewards="item.rewards"
            vehicle-image-size="shop"
            icons-only />
        </template>
      </Legend>
    </template>
    <template #tooltip="{ ctx }">
      <RecipeResultsTooltipContent
        class="outcome-tooltip"
        :title="dateFormatter.format(ctx.hit.datum.x * 1000)"
        :raid-count="{ count: ctx.hit.datum.total, exact: true }"
        :rows="tooltipRows(ctx)" />
    </template>
    <template v-if="!hasValues" #state>
      <template v-if="history.status === loading">
        <Loader compact />
      </template>
      <template v-else-if="isErrorStatus(history.status)">Не удалось загрузить график.</template>
      <template v-else-if="hasData">Выберите варианты в легенде.</template>
      <template v-else>Нет дней с достаточным числом походов.</template>
    </template>
  </TimeSeriesPanel>
</template>

<script setup lang="ts">
import { computed, markRaw, watch } from 'vue'
import { useIntervalFn, useNow } from '@vueuse/core'
import { isErrorStatus, loading, queryComputed } from '@/db'
import type { QueryRegion } from '@/shared/game/domain/region/regions'
import Legend from '@/shared/ui/chart/legend/Legend.vue'
import { useLegend } from '@/shared/ui/chart/legend/useLegend'
import { TimeSeriesChart, type TimeSeriesHit } from '@/shared/ui/chart/timeSeries/chart/TimeSeriesChart'
import TimeSeriesPanel from '@/shared/ui/chart/timeSeries/panel/TimeSeriesPanel.vue'
import { timeSeriesTooltipRows } from '@/shared/ui/chart/timeSeries/panel/timeSeriesTooltipRows'
import { DAY, utcDayStart, utcDayString } from '@/shared/ui/chart/timeSeries/utils/timeSeriesTime'
import { resolveMarkerStyle } from '@/shared/ui/chart/utils/markerStyle'
import Loader from '@/shared/ui/loaders/loader/Loader.vue'
import type { TooltipCtx } from '@/shared/uiKit/chart/universalChart/interaction/composable/components/chartTooltip/ChartTooltip'
import { formatRecipeResource } from '../../../resources/resourceCatalog'
import { recipesQueryOptions } from '../../../utils/recipesQuery'
import { formatOutcomeChance } from '../../utils/recipeFormatting'
import RecipeResultsTooltipContent from '../../utils/RecipeResultsTooltipContent.vue'
import RecipeRewardList from '../../utils/RecipeRewardList.vue'
import { recipeOutcomeHistoryQuery, type RaidOutcomeHistory } from './outcomeHistoryQuery'
import { outcomeColors } from './rewardColors'

type OutcomePoint = { x: number, y: number, total: number }

const props = defineProps<{ recipeId: string, region: QueryRegion }>()

const firstChartDay = '2026-12-02'
const minDailyRaids = 15
const minCurrentDayRaids = 50

const dateFormatter = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const moscowDayFormatter = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: 'Europe/Moscow' })
const now = useNow({ scheduler: update => useIntervalFn(update, 60_000) })
const currentDay = computed(() => moscowDayFormatter.format(now.value))
const history = queryComputed<RaidOutcomeHistory>(
  () => recipeOutcomeHistoryQuery(props.recipeId, props.region), recipesQueryOptions,
)

const sources = computed(() => {
  const rows = history.value.data
  const colors = outcomeColors(rows.map(row => row.rewards))
  return rows.map(({ rewards }, index) => ({
    tag: JSON.stringify(rewards),
    rewards,
    name: rewards.map(reward => {
      const { label, quantity } = formatRecipeResource(reward)
      return `${label || reward[1] || 'Неизвестная награда'} ${quantity}`.trim()
    }).join(' + ') || 'Награда не распознана',
    color: colors[index],
  }))
})

const legend = useLegend(sources)
const markerStyle = computed(() => resolveMarkerStyle(undefined, legend.items.value.length))
const chart = markRaw(new TimeSeriesChart<OutcomePoint>(
  legend.highlightSync, { smoothingMethod: 'monotone' },
))
chart.setTimeAxis('day')
chart.setValueFormat({
  formatValue: formatChance,
  minValue: 0,
  onlyFitted: false,
  slotWidth: 42,
})

const days = computed(() => {
  const totals = new Map<string, number>()
  for (const { raidsByDay } of history.value.data) {
    for (const [day, count] of Object.entries(raidsByDay)) {
      if (day < firstChartDay) continue
      totals.set(day, (totals.get(day) ?? 0) + count)
    }
  }

  const eligibleTotals = new Map([...totals].filter(([day, total]) => {
    const minRaids = day === currentDay.value ? minCurrentDayRaids : minDailyRaids
    return total >= minRaids
  }))
  const lastChartDay = [...eligibleTotals.keys()].sort().at(-1)
  if (!lastChartDay) return []

  const first = utcDayStart(firstChartDay)
  const last = utcDayStart(lastChartDay)
  return Array.from({ length: (last - first) / DAY + 1 }, (_, index) => {
    const x = first + (index + 0.5) * DAY
    const date = utcDayString(x)
    return { x, date, total: eligibleTotals.get(date) ?? 0 }
  })
})

const series = computed(() => history.value.data.map(({ raidsByDay }, index) => ({
  tag: sources.value[index].tag,
  points: days.value.map(({ x, date, total }) => {
    if (!total) return null
    const count = raidsByDay[date] ?? 0
    return { x, y: 100 * count / total, total }
  }),
})))

const hasData = computed(() => days.value.length > 0)
const hasValues = computed(() => hasData.value && legend.enabled.value.length > 0)

watch(legend.enabledTags, tags => chart.setEnabledSeries(tags), { immediate: true })
watch(series, value => chart.setSeries(value), { immediate: true })
watch(days, value => {
  if (!value.length) return

  const minX = value[0].x - DAY / 2
  const maxX = value[value.length - 1].x + DAY / 2
  chart.setZoomLimits({
    minX,
    maxX,
    minDeltaX: Math.min(maxX - minX, 3 * DAY),
    maxDeltaX: maxX - minX,
    elastic: true,
  })
  chart.setRenderBounds({ minX, maxX, minY: null, maxY: null })
}, { immediate: true })

function formatChance(value: number) {
  return formatOutcomeChance(value, 100)
}

function tooltipRows(ctx: TooltipCtx<TimeSeriesHit<OutcomePoint>>) {
  return timeSeriesTooltipRows(ctx, legend.enabled.value).map(({ tag, rewards, color, value, highlighted }) => ({
    key: tag,
    rewards,
    color,
    current: highlighted,
    chance: value === undefined ? '' : formatChance(value),
  }))
}
</script>

<style scoped lang="scss">
.outcome-chart.time-series-panel {
  --time-series-height: 260px;
  --time-series-gap: 8px;

  :deep(.panel-header) {
    display: none;
  }

  :deep(.universal-chart-root .labels) {
    .label {
      fill: var(--raccoon-text-muted);
    }

    .y-labels .label {
      transition: opacity 0.2s, filter 0.2s;

      &.label-outside-space,
      &.value-outside-bounds {
        visibility: visible;
        opacity: 0;
        filter: blur(2px);
      }
    }
  }

  .outcome-legend {
    --recipe-reward-icon-width: 24px;
    --recipe-reward-icon-height: 18px;
    --recipe-reward-icon-gap: 3px;

    gap: 5px 10px;
    color: var(--raccoon-text-muted);
    font-size: 12px;

    .rewards {
      gap: 2px 6px;
      font-variant-numeric: tabular-nums;

      :deep(.reward > .icon) {
        margin-inline: -5px;
        scale: 1.3;
      }
    }

    :deep(.item) {
      max-width: 100%;
      padding-block: 2px;

      &:is(.highlighted, :hover) {
        color: var(--raccoon-text);
      }

      .name {
        min-width: 0;
      }
    }
  }
}

.outcome-tooltip {
  max-height: 50dvh;
}
</style>
