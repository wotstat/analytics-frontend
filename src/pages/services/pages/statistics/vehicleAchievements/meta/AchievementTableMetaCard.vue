<template>
  <AchievementMetaFrame class="overview" :kind :region :message>
    <h2>{{ heading }}</h2>
    <div v-if="!message"
      class="viewport"
      :class="{
        intervals,
        fade: rows.length > 3,
        twitter: context.format === 'twitter',
      }">
      <table :class="{ 'with-delta': !intervals && showDelta }">
        <thead v-if="!intervals">
          <tr>
            <th><span v-fit-text>{{ columnTitle }}</span></th>
            <td v-for="metric in columns" :key="metric">
              <AchievementIcon :metric />
            </td>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in previewRows" :key="row.rowKey">
            <th>
              <div class="vehicle">
                <VehicleImage v-if="row.tankTag"
                  :tag="row.tankTag"
                  :game="regionToGame(row.region)"
                  size="preview"
                  loading="eager" />
                <span v-fit-text>{{ vehicleName(row) }}</span>
              </div>
            </th>
            <td v-if="intervals"
              class="track"
              :style="{ width: scale.width + 'px' }">
              <AchievementInterval
                :row
                :metrics="intervalMetrics"
                :scale
                :active-metric
                :delta-period
                :previous-value="previousValue(row)"
                :marker-size="kind === 'marks' ? 82 : 72" />
            </td>
            <template v-else>
              <td v-for="metric in columns" :key="metric">
                {{ formatMetaSlotValue(metric, row[metric]) }}
                <AchievementDelta v-if="showDelta"
                  class="change"
                  :value="achievementDelta(row, metric, deltaPeriod)" />
              </td>
            </template>
          </tr>
        </tbody>
      </table>
    </div>
  </AchievementMetaFrame>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { RenderContext } from '@/meta/utils'
import VehicleImage from '@/shared/game/components/vehicles/vehicleImage/VehicleImage.vue'
import { vehicleCatalog } from '@/shared/game/domain/vehicles/catalog'
import { regionToGame } from '@/shared/game/domain/wot'
import { vehicleName } from '../../vehicles/shared/vehicleName'
import { formatMetaSlotValue } from '../../vehicles/meta/utils/format'
import { useStatisticsMetaReady } from '../../shared/meta/utils/useStatisticsMetaReady'
import { useAchievementStatistics } from '../utils/useAchievementStatistics'
import { pinAchievementTank, useAchievementTableRows } from '../utils/useAchievementTableRows'
import { achievementDelta, type AchievementKind } from '../utils/achievements'
import { deltaOptions } from '../utils/achievementDeltaOptions'
import { intervalScale } from '../utils/intervalScale'
import AchievementDelta from '../AchievementDelta.vue'
import AchievementInterval from '../intervals/AchievementInterval.vue'
import AchievementMetaFrame from './utils/AchievementMetaFrame.vue'
import AchievementIcon from './utils/AchievementIcon.vue'
import { vFitText } from './utils/fitText'
import { readAchievementTableParams } from './utils/params'

const props = defineProps<{ context: RenderContext, kind: AchievementKind, heading: string }>()
const { region, tank, filters, sort, view } = readAchievementTableParams(props.kind, new URL(props.context.url))
const { statistics, tanks } = useAchievementStatistics(props.kind, ref(region))
const {
  rows, slots, activeMetric, intervalMetrics, previousValue,
} = useAchievementTableRows(props.kind, () => statistics.value.data, ref(sort), () => filters)

const intervals = view === 'intervals'
const previewRows = computed(() => {
  const tag = tank && tanks.value.bySlug.get(tank)
  return pinAchievementTank(rows.value, statistics.value.data, tag).slice(0, 4)
})
const scale = computed(() => intervalScale(previewRows.value, intervalMetrics.value, 584, previousValue))

const columns = slots.filter(slot => slot !== 'marks_p100')
const { deltaPeriod } = filters
const showDelta = deltaPeriod !== 'none'
const columnTitle = (() => {
  if (!showDelta) return 'Техника'
  return deltaOptions.find(option => option.value === deltaPeriod)?.selectedLabel
})()

const state = useStatisticsMetaReady(() => [statistics.value.status, vehicleCatalog.value.status])
const message = computed(() => {
  if (state.value === 'loading') return 'Загружаем статистику…'
  if (state.value === 'error') return 'Не удалось загрузить статистику'
  if (!previewRows.value.length) return 'По выбранным фильтрам нет данных'
})
</script>

<style scoped lang="scss">
.overview {
  h2 {
    position: absolute;
    top: 116px;
    left: 55px;
    margin: 0;
    font-weight: 700;
    font-size: 90px;
    line-height: 1.04;
    letter-spacing: 1px;
    color: white;
    text-shadow: 0 2px 7px #080f1c48;
    white-space: nowrap;
  }

  .viewport {
    position: absolute;
    inset: 251px 58px 0;
    overflow: hidden;

    &.fade {
      mask-image: linear-gradient(#000 55%, #000b 82%, #0004);
    }

    &.twitter .vehicle { height: 78px; }
  }

  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    font-size: 40px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  th, td {
    padding: 0;
    white-space: nowrap;
  }

  th {
    text-align: left;
    width: 416px;

    span {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  td {
    text-align: center;
    color: #c5ccdb;
  }

  thead {
    th {
      color: #9ba6ba;
      font-size: 32px;
    }

    td {
      height: 78px;
      color: #b1bbcf;
    }

    svg {
      display: block;
      width: 56px;
      height: 36px;
      margin: auto;
    }
  }

  &.mastery {
    th { width: 392px; }

    thead svg {
      width: 54px;
      height: 43px;
    }
  }

  tbody tr { border-top: 1.5px solid #ffffff22; }

  .vehicle {
    display: flex;
    align-items: center;
    height: 86px;
    gap: 12px;
    font-size: 37px;

    img {
      height: 100%;
      object-fit: contain;
      flex: none;
    }

    span { min-width: 0; }
  }

  .intervals {
    --interval-accent: var(--accent);

    top: 275px;
    pointer-events: none;

    table {
      height: calc(100% - 43px);
      border-bottom: 1.5px solid #ffffff22;
    }

    th { width: auto; }
    .vehicle { margin-right: 16px; }

    .track {
      box-sizing: content-box;
      height: 100px;
      padding-inline: 38px;
      background-image: linear-gradient(90deg, #ffffff0d 1.5px, transparent 1.5px);
      background-size: calc(100% / 6) 100%;
    }

    &.twitter .track { height: 92px; }
    .interval { margin: 0; }

    :deep(.connector),
    :deep(.trail) {
      height: 3px;
    }

    :deep(.caret) {
      width: 13px;
      height: 13px;
    }
  }

  .with-delta {
    thead th { font-size: 30px; }
    tbody td { font-size: 36px; }

    .change {
      display: block;
      font-size: 24px;
      line-height: 1.05;
      margin-top: 2px;

      &.no-change { color: #909bad; }
    }
  }

  td:last-child { color: var(--accent); }
}
</style>
