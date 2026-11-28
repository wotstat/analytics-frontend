<template>
  <Transition name="fade">
    <section class="vehicle-statistics" v-if="data.length > 0">
      <div class="header">
        <h3>История боёв<Transition name="fade-day"><span v-if="displayedDay">, день {{ displayedDay }}</span>
          </Transition>
        </h3>
        <button class="more" @click="onClickShowMore" v-if="props.history.length > SHOW_MORE_THRESHOLD">
          {{ showMore ? 'Меньше' : 'Больше' }}
        </button>
      </div>
      <hr class="separator">

      <div class="table-container mt-font">
        <ComposableTable :rows="displayedRows" :columns :sort="sorting.sort.value" @sort="sorting.toggle"
          heading-tooltip-class="comp7-tooltip" :row-key="row => row.key">

          <template #header="{ column: { key: col } }">
            <p v-if="col == 0">№</p>
            <Icon v-else class="heading-icon" :icon="([
              'tank',
              'arena',
              'tank',
              'dmg',
              'assist',
              'prestige-points',
              'kill',
              'battles',
            ] as const)[col]" />
          </template>

          <template #cell="{ value, row: { index }, column: { key: col } }">
            <template v-if="col === 0">{{ (value as number) + 1 }}</template>
            <template v-else-if="col === 1">
              <div class="minimap">
                <MinimapTooltip
                  :tag="props.history[index].arena"
                  class="image"
                  :game
                  gameplay="comp7"
                  :team="props.history[index].team" />
                <p>{{ getArenaName(props.history[index].arena) }}</p>
              </div>
            </template>
            <template v-else-if="col === 2">
              <div class="vehicle">
                <VehicleImage :tag="props.history[index].tankTag" class="image" :size="'preview'" :game />
                <VehicleLevel :level="props.history[index].tankLevel" />
                <VehicleType
                  :type="isVehicleType(props.history[index].tankType) ? props.history[index].tankType : 'any'"
                  class="type" />
                <p>{{ getTankName(props.history[index].tankTag, true) }}</p>
              </div>
            </template>
            <template v-else-if="col === 7">
              <div class="rating" v-if="value">
                <span class='delta green' v-if="(value as number) > 0">+{{ value }}</span>
                <span class='delta red' v-else-if="(value as number) < 0">{{ value }}</span>
              </div>
              <div class="rating-qual" :class="props.history[index].result == 'win' ? 'green' : 'red'" v-else>
                <Icon :icon="'battles'" />
              </div>
            </template>
            <template v-else>{{ roundProcessor(value as number) }}</template>
          </template>

        </ComposableTable>
      </div>

      <div class="footer">
        <div class="spacer flex-1"></div>
        <TipShiftKeyForShowMore ref="shiftKeyForShowMoreBubble"
          :display="props.history.length > limit && showMore && maxTouchPoints == 0" />
        <button class="more" @click="increaseLimit" v-if="props.history.length > limit && showMore">
          Загрузить ещё...
        </button>
      </div>
    </section>
  </Transition>
</template>


<script setup lang="ts">
import Icon from '@/shared/game/components/efficiencyIcon/Icon.vue'
import VehicleType from '@/shared/game/components/vehicles/vehicleType/VehicleType.vue'
import VehicleImage from '@/shared/game/components/vehicles/vehicleImage/VehicleImage.vue'
import VehicleLevel from '@/shared/game/components/vehicles/vehicleLevel/VehicleLevel.vue'
import { useBattleResultTable } from './useBattleHistory'
import { isVehicleType } from '@/shared/game/components/vehicles/vehicleType/vehicleTypeToImage'
import { getArenaName, getTankName } from '@/shared/i18n/i18n'
import { roundProcessor } from '@/shared/utils/processors/processors'
import { computed, ref, watch, useTemplateRef } from 'vue'
import { GameVendor } from '@/shared/game/domain/wot'
import ComposableTable from '@/shared/ui/composableTable/ComposableTable.vue'
import { useTableSorting, statisticsColumns } from '../../shared/useTableSorting'
import MinimapTooltip from '@/shared/game/components/minimap/MinimapTooltip.vue'
import TipShiftKeyForShowMore from '../tips/TipShiftKeyForShowMore.vue'

const SHOW_MORE_THRESHOLD = 7
const START_LIMIT = 20

const columnLabels = [
  'Номер боя',
  'Карта',
  'Танк',
  'Урон',
  'Содействие',
  'Очки престижа',
  'Уничтожения',
  'Изменение рейтинга',
]

const props = defineProps<{
  history: ReturnType<typeof useBattleResultTable>['value'],
  displayedDay: number | null,
  game: GameVendor
  nickname: string
}>()

const showMore = ref(false)
const limit = ref(START_LIMIT)
const shiftKeyForShowMoreBubble = useTemplateRef<InstanceType<typeof TipShiftKeyForShowMore>>('shiftKeyForShowMoreBubble')

const maxTouchPoints = navigator.maxTouchPoints || 0

watch(() => props.nickname, (value, old) => {
  if (value !== old) {
    showMore.value = false
    limit.value = START_LIMIT
  }
})

const data = computed(() => props.history.map((v, i) => [
  i,
  v.arena,
  v.tankTag,
  v.damage,
  v.assist,
  v.prestigePoints,
  v.kills,
  v.ratingDelta
]))

const displayLimit = computed(() => props.history.length > SHOW_MORE_THRESHOLD && !showMore.value ? SHOW_MORE_THRESHOLD - 2 : limit.value)

function onClickShowMore() {
  showMore.value = !showMore.value
  if (!showMore.value) {
    limit.value = START_LIMIT
  }
}

function increaseLimit(e: PointerEvent) {
  if (e.shiftKey) shiftKeyForShowMoreBubble.value?.accept()
  else shiftKeyForShowMoreBubble.value?.wrong()

  limit.value += e.shiftKey ? 100 : 30
}

const columns = statisticsColumns(columnLabels).map(column => ({
  ...column,
  sortable: column.key !== 1 && column.key !== 2,
  width: column.key === 0 ? 50 : column.key === 1 || column.key === 2 ? 230 : '1fr',
  minWidth: 86,
}))
const sorting = useTableSorting(data, { rowKey: index => index, defaultOrderBy: 0 })
const displayedRows = computed(() => sorting.rows.value.slice(0, displayLimit.value))

</script>


<style lang="scss" scoped>
.header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;

  h3 {
    margin: 0;
    font-size: 22px;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.87);
  }

  .more {
    margin-bottom: -10px;
  }
}

.more {
  background: none;
  border: none;
  color: var(--blue-thin-color, #fff);
  padding-right: 0;
  font-size: 14px;

  &:hover {
    color: var(--blue-thin-color-hover, #fff);
  }
}

.footer {
  gap: 0;
  height: 20px;
  display: flex;
  align-items: center;

  .more {
    margin-left: 5px;
  }
}

hr {
  margin: 5px 0;

  border: none;
  border-bottom: 1px solid var(--color-separator, #54545899);

}

.table-container {
  font-size: 14px;
  padding-bottom: 5px;

  .heading-icon { width: 40px; display: block; margin: 0 auto; }


  .minimap {
    display: flex;
    align-items: center;
    margin-left: 10px;
    font-weight: normal;

    .image {
      flex-shrink: 0;
      height: 40px;
      width: 40px;
      user-select: none;
      margin: 5px;
      border-radius: 4px;
      overflow: hidden;
      margin-right: 10px;
      box-shadow: 0 0 2px rgba(0, 0, 0, 0.1);
    }

    p {
      font-size: 15px;
      line-height: 16px;
      white-space: nowrap;
    }
  }

  .vehicle {
    display: flex;
    align-items: center;
    margin-left: 10px;
    font-weight: normal;

    .image {
      flex-shrink: 0;
      height: 50px;
      user-select: none;
      pointer-events: none;
    }

    .type {
      height: 16px;
      margin: 0 3px;
    }

    p {
      font-size: 14px;
      line-height: 16px;
      white-space: nowrap;
    }
  }

  .rating {
    font-size: 17px;
    margin-right: 0.3em;

    .delta {
      &.green {
        color: #4aff62;
      }

      &.red {
        color: #ff4e4e;
      }
    }
  }

  .rating-qual {
    display: flex;
    justify-content: center;
    width: 40px;
    margin: 0 auto;

    &.green {
      color: var(--green-color, #4aff62);
    }

    &.red {
      color: var(--red-color, #ff4e4e);
    }
  }

}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s, filter 0.15s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  filter: blur(3px);
}

.fade-day-enter-active,
.fade-day-leave-active {
  transition: opacity 0.15s, filter 0.15s;
}

.fade-day-enter-from,
.fade-day-leave-to {
  opacity: 0;
  filter: blur(4px);
}
</style>
