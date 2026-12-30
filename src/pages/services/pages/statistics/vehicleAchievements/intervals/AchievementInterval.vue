<template>
  <span
    class="interval"
    :class="{ compact }"
    :style="{ '--icon-size': iconSize + 'px' }">
    <span v-for="tick in scale.ticks"
      :key="tick"
      class="grid-line"
      :style="{ left: scale.position(tick) + 'px' }"></span>

    <span v-for="marker in markers"
      :key="marker.metric"
      class="marker"
      :class="{
        active: marker.metric === activeMetric,
        highlighted: marker.metric === highlighted,
      }"
      :style="{ '--x': marker.x + 'px' }">
      <span v-if="marker.line"
        class="connector"
        :class="{ 'from-active': marker.fromActive }"
        :style="marker.line"></span>

      <span class="badge"
        :style="{ width: marker.radius * 2 + 2 + 'px' }"
        @mouseenter="highlighted = marker.metric"
        @mouseleave="highlighted = undefined"
        @pointerup="onPointerUp($event, marker.metric)"
        @touchend.prevent>
        <Icon :icon="availableSlots[marker.metric].icon" />
      </span>

      <Transition name="values">
        <span v-if="highlighted === marker.metric"
          class="values mt-font"
          data-nosnippet
          :style="{
            '--left': -marker.x + 'px',
            '--right': scale.width - marker.x + 'px',
          }">
          <span v-for="metric in marker.metrics"
            :key="metric"
            class="value"
            :class="{ primary: metric === marker.metric }">
            <Icon v-if="marker.metrics.length > 1"
              :icon="availableSlots[metric].icon" />
            {{ formatSlotValue(metric, row[metric]) }}
            <AchievementDelta v-if="deltaPeriod !== 'none'"
              class="change"
              :value="achievementDelta(row, metric, deltaPeriod)" />
          </span>
        </span>
      </Transition>
    </span>

    <span v-if="trail"
      class="trail"
      :class="{ up: trail.up }"
      :style="trail.style">
      <TriangleUp v-if="trail.caret" class="caret" />
    </span>
    <span v-if="!markers.length">—</span>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, type CSSProperties } from 'vue'
import { useEventListener } from '@vueuse/core'
import Icon from '@/shared/game/components/efficiencyIcon/Icon.vue'
import { availableSlots, formatSlotValue, type Slot } from '../../vehicles/metrics/catalog/vehicleMetrics'
import AchievementDelta from '../AchievementDelta.vue'
import TriangleUp from '../assets/triangle-up.svg'
import { achievementDelta, type AchievementDeltaSelection, type AchievementStatisticsRow } from '../utils/achievements'
import type { IntervalScale } from '../utils/intervalScale'

const props = defineProps<{
  row: AchievementStatisticsRow
  metrics: Slot[]
  scale: IntervalScale
  compact?: boolean
  markerSize?: number
  activeMetric: Slot
  deltaPeriod: AchievementDeltaSelection
  previousValue: number | null
}>()

// Размеры рисунка без прозрачных полей в исходных SVG 32 × 32.
const markWidths: Partial<Record<Slot, number>> = {
  marks_p65: 9,
  marks_p85: 14,
  marks_p95: 20,
  marks_p100: 25,
}
const masteryWidth = 22
const iconSize = computed(() => {
  if (props.markerSize) return props.markerSize
  if (props.compact || props.scale.width < 440) return 26
  return 36
})

const highlighted = ref<Slot>()
const tapped = shallowRef<EventTarget | null>(null)

function onPointerUp(event: PointerEvent, metric: Slot) {
  if (event.pointerType !== 'touch') return
  tapped.value = tapped.value === event.currentTarget ? null : event.currentTarget
  highlighted.value = tapped.value ? metric : undefined
}

useEventListener(() => tapped.value ? document : null, ['pointerdown', 'scroll'], event => {
  if (event.target === tapped.value) return
  tapped.value = null
  highlighted.value = undefined
}, { capture: true, passive: true })

type Point = { metric: Slot, x: number, radius: number, left: number, right: number }
type Group = { point: Point, metrics: Slot[] }

// Оба края задаём от начала шкалы, чтобы округление ширины не сдвигало конец линии.
function lineStyle(start: number, end: number) {
  return { left: start + 'px', right: `calc(100% - ${end}px)` }
}

function connector(from: Point, to: Point) {
  if (to.left - from.right < 2) return
  return lineStyle(from.right, to.left)
}

const markers = computed(() => {
  const ratio = iconSize.value / 32
  let remaining = props.metrics.flatMap(metric => {
    const value = props.row[metric]
    if (value == null || !Number.isFinite(value)) return []

    const x = props.scale.position(value)
    const radius = (markWidths[metric] ?? masteryWidth) * ratio / 2
    const inset = radius + 2
    return [{ metric, x, radius, left: x - inset, right: x + inset }]
  })

  // Сначала оставляем активную планку, затем самую высокую из оставшихся.
  // Скрываем только значки, пересекающиеся с выбранным, чтобы сохранить крайние точки.
  const groups: Group[] = []
  while (remaining.length) {
    const point = remaining.find(p => p.metric === props.activeMetric) ?? remaining.at(-1)!
    const group = remaining.filter(p => Math.abs(p.x - point.x) < p.radius + point.radius + 2)

    groups.push({ point, metrics: group.map(p => p.metric) })
    remaining = remaining.filter(p => !group.includes(p))
  }

  groups.sort((a, b) => a.point.x - b.point.x)
  return groups.map(({ point, metrics }, index) => {
    const previous = groups[index - 1]?.point
    return {
      ...point,
      metrics,
      line: previous && connector(previous, point),
      fromActive: previous?.metric === props.activeMetric,
    }
  })
})

const trail = computed(() => {
  if (props.previousValue === null) return
  const active = markers.value.find(marker => marker.metric === props.activeMetric)
  if (!active) return

  const previous = props.scale.position(props.previousValue)
  const up = previous < active.x
  const start = up ? previous : active.right
  const end = up ? active.left : previous
  if (end - start < 5) return

  // При большом сдвиге линия может пересечь несколько соседних значков.
  const gaps: string[] = []
  let caret = true
  for (const { left, right } of markers.value) {
    if (previous > left - 3.5 && previous < right + 3.5) caret = false
    if (right <= start || left >= end) continue

    const from = left - start
    const to = right - start
    gaps.push(`black ${from}px, transparent ${from}px ${to}px, black ${to}px`)
  }

  const style: CSSProperties = lineStyle(start, end)
  if (gaps.length) style['--mask'] = `linear-gradient(90deg, ${gaps.join(', ')})`
  return { up, caret, style }
})
</script>

<style scoped lang="scss">
.interval {
  --inset: calc(var(--interval-inset) - 3px);
  // При чётной высоте сдвиг на -50% приходится на целое число пикселей.
  --badge-height: round(nearest, var(--icon-size) * 0.6, 2px);

  display: block;
  position: relative;
  height: 100%;
  min-height: calc(var(--badge-height) + 30px);
  margin: 0 var(--inset);
  color: #aab2c2;

  // В одном слое Safari не сдвигает маркеры при наведении и раскрытии строки.
  transform: translateZ(0);
}

.grid-line {
  position: absolute;
  top: var(--interval-grid-top, 0);
  bottom: 0;
  width: 1px;
  background: rgba(215, 227, 255, 0.075);
  pointer-events: none;
  transition: top var(--composable-table-row-transition);
}

.marker {
  position: absolute;
  inset: 50% 0 auto;
  transition: color 0.15s ease-out;

  &.highlighted {
    color: white;
  }

  &.active {
    color: var(--interval-accent);
  }

  .badge {
    display: grid;
    place-items: center;
    position: absolute;
    left: var(--x);
    transform: translate(-50%, -50%);
    height: var(--badge-height);

    svg {
      position: absolute;
      width: var(--icon-size);
      height: var(--icon-size);
      pointer-events: none;
    }

    &::before {
      content: '';
      position: absolute;
      inset: -13px 0 -4px;
    }
  }

  .values {
    position: absolute;
    left: var(--x);
    bottom: calc(var(--badge-height) / 2 + 3px);
    display: flex;
    gap: 8px;
    transform: translateX(clamp(var(--left) - var(--inset), -50%, var(--right) + var(--inset) - 100%));
    font-size: 15px;
    line-height: 16px;
    pointer-events: none;
    white-space: nowrap;
  }

  .values-enter-active,
  .values-leave-active {
    transition-property: opacity, translate, filter;
    transition-timing-function: ease-out;
  }

  .values-enter-active {
    transition-duration: 0.15s;
  }

  .values-leave-active {
    transition-duration: 0.09s;
  }

  .values-enter-from,
  .values-leave-to {
    opacity: 0;
    translate: 0 4px;
    filter: blur(1.5px);
  }

  .value {
    display: flex;
    align-items: center;

    &:not(.primary) {
      color: #c1c8d6;
    }

    .change {
      margin-left: 5px;
      font-size: 12px;
    }

    > svg {
      width: 20px;
      height: 20px;
      margin-block: -2px;
      margin-right: -1.5px;
    }
  }
}

.interval.compact {
  .values {
    bottom: calc(var(--badge-height) / 2 + 1px);
  }

  // Группа занимает место шкалы, не перекрывая соседние строки.
  &:has(.value + .value) {
    .connector,
    .trail,
    .badge svg {
      opacity: 0;
    }

    .values {
      top: 0;
      bottom: auto;
      left: 50%;
      transform: translate(-50%, -50%);
      display: grid;
      gap: 2px;

      &:has(.value:nth-child(3)) {
        gap: 0;
        line-height: 14px;
        font-size: 14px;

        .value > svg {
          width: 18px;
          height: 18px;
        }
      }

      &:has(.value:nth-child(4)) {
        grid-template-columns: repeat(2, max-content);
        gap: 4px 8px;
      }
    }
  }
}

.connector {
  position: absolute;
  top: -1px;
  height: 2px;
  background: linear-gradient(90deg, #838ea3, currentColor);
  opacity: 0.42;
  pointer-events: none;
}

.active .connector,
.connector.from-active {
  opacity: 0.72;
}

.connector.from-active {
  background: linear-gradient(90deg, var(--interval-accent), #838ea3);
}

.trail {
  position: absolute;
  top: calc(50% - 1px);
  height: 2px;
  color: #ff6060;
  pointer-events: none;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(var(--direction, 90deg), currentColor, color-mix(in srgb, currentColor 55%, #25282e));
    mask-image: var(--mask, none);
  }

  .caret {
    position: absolute;
    top: 50%;
    left: 100%;
    translate: -50% -50%;
    rotate: -90deg;
    width: 7px;
    height: 7px;
  }

  &.up {
    --direction: 270deg;
    color: #57ff6e;

    .caret {
      left: 0;
      rotate: 90deg;
    }
  }
}
</style>
