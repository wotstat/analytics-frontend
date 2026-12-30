<template>
  <AchievementMetaFrame :kind :region :class="layout" :lineup :message>
    <h2 v-if="message" class="fallback">{{ heading }}</h2>
    <template v-else>
      <div v-if="layout !== 'lineup'" class="intro">
        <h2 v-fit-text class="mt-font">
          <template v-if="layout === 'group'">{{ count }} {{ tankWord(count) }}</template>
          <template v-else-if="layout === 'pair' && !sameTank">
            {{ vehicles[0].name }}<small>vs</small>{{ vehicles[1].name }}
          </template>
          <template v-else>{{ vehicles[0].name }}</template>
        </h2>
        <div v-if="layout === 'single'" class="subtitle">
          {{ kind === 'marks' ? 'Отметки на стволе' : heading }}
        </div>
        <div v-else class="subtitle">
          <AchievementIcon :metric="primary" />
          {{ metricTitle }}
        </div>
      </div>

      <div v-if="layout !== 'pair'" class="vehicles">
        <div v-for="vehicle in vehicles"
          :key="vehicle.tag"
          class="vehicle"
          :style="{ color: vehicle.color }">
          <VehicleImage v-if="vehicle.tankTag"
            :tag="vehicle.tankTag"
            :game="regionToGame(vehicle.region)"
            size="shop"
            loading="eager" />
          <span v-if="layout === 'lineup'" v-fit-text class="mt-font">{{ vehicle.label }}</span>
        </div>
        <div v-if="layout === 'lineup' && extra" class="more mt-font">
          <b>+{{ extra }}</b>
          {{ tankWord(extra) }}
        </div>
      </div>

      <AchievementChart
        class="graph"
        :lines
        :count
        :until="now"
        :options="{ step, averageWindow }" />
    </template>
  </AchievementMetaFrame>
</template>

<script setup lang="ts">
import '@/styles/mtfont.scss'
import { computed } from 'vue'
import { useMetaReady } from '@/meta/cards/useMetaReady'
import type { RenderContext } from '@/meta/utils'
import VehicleImage from '@/shared/game/components/vehicles/vehicleImage/VehicleImage.vue'
import { regionToGame } from '@/shared/game/domain/wot'
import { linePathWasmReady } from '@/shared/uiKit/chart/universalChart/plot/line/autoLine/linePath/LinePath'
import { useCompareMeta } from '../../../vehicles/meta/utils/useCompareMeta'
import { achievementLabel } from '../../utils/achievementSeries'
import { achievements, type AchievementKind } from '../../utils/achievements'
import AchievementMetaFrame from '../utils/AchievementMetaFrame.vue'
import AchievementIcon from '../utils/AchievementIcon.vue'
import { vFitText } from '../utils/fitText'
import { readAchievementCompareParams } from '../utils/params'
import AchievementChart from './chart/AchievementChart.vue'
import type { AchievementLine } from './chart/AchievementChart'

const props = defineProps<{
  context: RenderContext
  kind: AchievementKind
  heading: string
  tankTag?: string
}>()
const params = readAchievementCompareParams(props.kind, new URL(props.context.url), props.tankTag)
const { sources, regions, region, step, averageWindow } = params

const count = sources.length
const layout = (() => {
  if (count === 1) return 'single'
  if (count === 2) return 'pair'
  if (count >= 10) return 'group'
  return 'lineup'
})()
const visible = count === 4 ? 4 : Math.min(count, 3)
const extra = count - visible

const plural = new Intl.PluralRules('ru')
function tankWord(number: number) {
  const form = plural.select(number)
  if (form === 'one') return 'танк'
  if (form === 'few') return 'танка'
  return 'танков'
}

// По умолчанию у одного танка показываем три отметки. Явный выбор 100% сохраняем.
const { slots, defaultSortSlot } = achievements[props.kind]
const allMetrics = params.metrics.length === slots.length
const metrics = params.metrics.filter(slot => !allMetrics || slot !== 'marks_p100')
const primary = metrics.find(slot => slot === defaultSortSlot) ?? metrics[0] ?? defaultSortSlot

const metricTitle = (() => {
  if (primary === 'mastery_p99') return 'Знак «Мастер»'
  if (primary === 'marks_p100') return 'Отметка 100%'
  const label = achievementLabel(primary)
  return props.kind === 'marks' ? `${label} отметка` : label
})()

// У больших подборок показываем общее число танков, но для фоновых линий достаточно первых двенадцати.
const previewSources = metrics.length ? sources.slice(0, 12) : []
const now = Date.now()
const beforeDay = new Date(now).toISOString().slice(0, 10)
const { series, state } = useCompareMeta(previewSources, primary, beforeDay, { step })

// Регистрируем ожидание до загрузки данных, пока сам график ещё не смонтирован.
useMetaReady(async () => {
  if (!previewSources.length) return
  if (await linePathWasmReady() !== 'ready') throw new Error('Не удалось загрузить модуль графика')
})

const message = computed(() => {
  if (params.invalidComparison) return 'Некорректная ссылка сравнения'
  if (!metrics.length) return 'Не выбраны планки для сравнения'
  if (!count) return 'Нет включённых танков для сравнения'
  if (state.value === 'error') return 'Не удалось загрузить историю планок'
  if (state.value === 'loading') return 'Загружаем историю планок…'
})

const lineup = computed(() => {
  if (layout !== 'lineup' || message.value) return
  return { metric: primary, title: metricTitle }
})

const sameTank = computed(() => {
  if (regions.length !== 2 || series.value.length !== 2) return false
  return series.value[0].name === series.value[1].name
})

const colors = ['var(--accent)', count === 2 ? '#c3cada' : '#e2e8f6', '#91b8e1', '#79dbc6']
const vehicles = computed(() => {
  const visibleSeries = series.value.slice(0, visible)
  return visibleSeries.map(({ tag, name, selection, filters }, index) => {
    const region = filters.regions[0]
    let label = name
    if (regions.length > 1) label = sameTank.value ? region : `${name} · ${region}`
    return { tag, name, region, label, tankTag: selection.tankTag, color: colors[index] }
  })
})

const lines = computed<AchievementLine[]>(() => {
  if (count === 1) {
    const shades = ['var(--accent)', '#a7adbd', '#838da1', '#6e788c']
    return metrics.map((slot, index) => ({ slot, history: series.value[0].history, color: shades[index] }))
  }

  return series.value.map((source, index) => ({
    slot: primary,
    history: source.history,
    color: vehicles.value[index]?.color ?? '#a6b0c5',
    name: vehicles.value[index]?.label,
    muted: index >= visible,
  }))
})
</script>

<style scoped lang="scss">
.fallback {
  position: absolute;
  top: 116px;
  left: 55px;
  margin: 0;
  font-size: 80px;
}

.intro {
  position: absolute;
  top: 118px;
  left: 54px;
  width: 620px;
  height: 194px;
  display: flex;
  flex-direction: column;
  justify-content: center;

  h2 {
    margin: 0;
    font-size: 135px;
    line-height: 1;
    font-weight: 800;
    white-space: nowrap;
  }

  small {
    font-size: .58em;
    margin: 0 .35em;
    color: #a8adbf;
  }

  .subtitle {
    display: flex;
    align-items: center;
    gap: 20px;
    margin: 5px 0 0 4px;
    font-size: 48px;
    color: #e3e3ed;

    svg {
      width: 47px;
      height: 33px;
      color: var(--accent);
    }
  }
}

.mastery .intro .subtitle svg {
  width: 59px;
  height: 51px;
}

.graph {
  position: absolute;
  inset: 360px 58px 42px;
}

.vehicles img {
  position: absolute;
  filter: drop-shadow(0 13px 10px #0007);
}

.single .vehicles img {
  width: 447px;
  top: 20px;
  right: 65px;
}

.pair {
  .intro {
    top: 98px;
    right: 58px;
    width: auto;
  }

  .graph { top: 324px; }
}

.lineup .vehicles {
  position: absolute;
  inset: 104px 40px auto;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  text-align: center;
  font-size: 42px;
  font-weight: 800;
  line-height: 1.04;

  img {
    display: block;
    position: static;
    margin: auto;
    width: 237px;
    height: 176px;
    object-fit: contain;
    filter: drop-shadow(0 10px 12px #0008);
  }

  span {
    display: block;
    margin: 0 10px;
    white-space: nowrap;
  }

  .more {
    color: #c3cada;
    font-size: 39px;

    b {
      display: grid;
      place-items: end center;
      height: 176px;
      font-size: 109px;
      font-weight: 800;
      color: #e1e4ee;
    }
  }
}

.group {
  .intro {
    width: 450px;

    h2 {
      font-size: 112px;
      line-height: 1.1;
    }

    .subtitle {
      margin-top: 12px;
      gap: 15px;
      font-size: 45px;
    }
  }

  .vehicle:first-child img {
    z-index: 1;
    top: 63px;
    left: 650px;
    width: 382px;
    filter: drop-shadow(0 11px 9px #0007);
  }

  .vehicle:not(:first-child) img {
    opacity: .94;
    filter: contrast(.9) saturate(.9) drop-shadow(0 8px 7px #0005);
  }

  .vehicle:nth-child(2) img {
    top: 93px;
    left: 479px;
    width: 288px;
  }

  .vehicle:last-child img {
    top: 100px;
    left: 888px;
    width: 283px;
  }
}
</style>
