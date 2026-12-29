<template>
  <TableFiltersPopover :active-count="activeCount" @reset="resetFilters">
    <template #default="{ isModal }">
      <div class="filters-content" :class="{ 'modal-mode': isModal }">
        <section class="group panel-section">
          <h3 class="group-label">Показывать</h3>
          <div class="vehicle-options">
            <OptionButtons v-if="showTypes"
              v-model:selected="types"
              :options="vehicleTypes"
              fill-range
              class="vehicle-options-row types">
              <template #default="{ option }">
                <VehicleType :type="option" class="type-icon" />
              </template>
            </OptionButtons>
            <div v-if="showTankFilters" class="nations">
              <button v-for="nation in availableNations"
                :key="nation"
                class="option nation"
                :class="{ active: filters.nations.includes(nation) }"
                v-tooltip:vehicleFilters.top-float="{ text: nationNames[nation], delay: 500 }"
                @click="selectNation(nation, $event)">
                <Nation :nation="nation" class="flag" />
              </button>
            </div>
            <OptionButtons v-if="showLevels"
              v-model:selected="levels"
              :options="vehicleLevels"
              fill-range
              class="vehicle-options-row levels mt-font">
              <template #default="{ option }">{{ romanNumberProcessor(option) }}</template>
            </OptionButtons>
            <OnlyActualOption
              v-if="showTankFilters"
              :model-value="filters.onlyActual"
              :is-modal="isModal"
              @update:model-value="filters = { ...filters, onlyActual: $event }" />
          </div>
        </section>

        <TableThresholdFilter
          :model-value="filters.minBattles"
          :thresholds="battleThresholds"
          :is-modal="isModal"
          label="Боёв больше"
          :help-text="showTankFilters ? battlesHelp : undefined"
          @update:model-value="filters = { ...filters, minBattles: $event }" />
        <TableThresholdFilter
          :model-value="filters.minPlayers"
          :thresholds="playerThresholds"
          :is-modal="isModal"
          label="Игроков больше"
          :help-text="showTankFilters ? playersHelp : undefined"
          @update:model-value="filters = { ...filters, minPlayers: $event }" />
      </div>
    </template>
  </TableFiltersPopover>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Nation from '@/shared/game/components/vehicles/nation/Nation.vue'
import { nationNames, type Nation as NationId } from '@/shared/game/domain/vehicles/nations'
import VehicleType from '@/shared/game/components/vehicles/vehicleType/VehicleType.vue'
import { vehicleTypes } from '@/shared/game/domain/vehicles/types'
import OptionButtons from '@/shared/uiKit/selection/OptionButtons.vue'
import { selectOptionWithModifiers } from '@/shared/uiKit/selection/selectOptionWithModifiers'
import { romanNumberProcessor } from '@/shared/utils/processors/processors'
import OnlyActualOption from '../../../shared/table/filters/OnlyActualOption.vue'
import TableFiltersPopover from '../../../shared/table/filters/TableFiltersPopover.vue'
import TableThresholdFilter from '../../../shared/table/filters/TableThresholdFilter.vue'
import { battleThresholds } from '../../../shared/table/filters/battleThresholds'
import type { VehicleGrouping } from '../../shared/vehicleGrouping'
import {
  createLocalVehicleFilters, DEFAULT_MIN_BATTLES, DEFAULT_MIN_PLAYERS, DEFAULT_ONLY_ACTUAL,
  vehicleLevels, playerThresholds, type LocalVehicleFilters
} from './localFilters'

const battlesHelp = 'Порог отсечения по числу боёв, полезен чтоб скрыть тестовые танки.'
const playersHelp = 'Порог отсечения по числу игроков, полезен чтоб скрыть тестовые танки.'

const filters = defineModel<LocalVehicleFilters>({ required: true })
const { grouping, availableNations } = defineProps<{
  grouping: VehicleGrouping
  availableNations: readonly NationId[]
}>()

const showLevels = computed(() => grouping !== 'classes')
const showTypes = computed(() => grouping !== 'levels')
const showTankFilters = computed(() => grouping === 'tanks')
const types = computed({
  get: () => filters.value.types,
  set: types => { filters.value = { ...filters.value, types } },
})
const levels = computed({
  get: () => filters.value.levels,
  set: levels => { filters.value = { ...filters.value, levels } },
})

const activeCount = computed(() => {
  const { levels, nations, types, onlyActual, minBattles, minPlayers } = filters.value
  let count = Number(minBattles !== DEFAULT_MIN_BATTLES) + Number(minPlayers !== DEFAULT_MIN_PLAYERS)

  if (showLevels.value) count += levels.length
  if (showTypes.value) count += types.length
  if (showTankFilters.value) count += nations.length + Number(onlyActual !== DEFAULT_ONLY_ACTUAL)

  return count
})

function resetFilters() {
  const defaults = createLocalVehicleFilters()

  if (showTankFilters.value) {
    filters.value = defaults
    return
  }

  filters.value = {
    ...filters.value,
    levels: showLevels.value ? defaults.levels : filters.value.levels,
    types: showTypes.value ? defaults.types : filters.value.types,
    minBattles: defaults.minBattles,
    minPlayers: defaults.minPlayers,
  }
}

function selectNation(nation: NationId, event: MouseEvent) {
  const nations = selectOptionWithModifiers(filters.value.nations, nation, availableNations, event, true)
  filters.value = { ...filters.value, nations }
}
</script>

<style scoped lang="scss">
.filters-content {
  .option {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    min-width: 0;
    height: 26px;
    padding: 0 3px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.08);

    @media (hover: hover) and (pointer: fine) {
      &:hover {
        background: rgba(255, 255, 255, 0.18);
      }
    }

    &.active {
      background: var(--blue-color);
    }
  }

  .vehicle-options-row {
    --option-buttons-gap: 4px;
    --option-buttons-wrap: nowrap;
    --option-button-flex: 1;
    --option-button-height: 26px;
    --option-button-padding: 0 3px;
    --option-button-radius: 4px;
  }

  .group {
    .vehicle-options {
      display: flex;
      flex-direction: column;
      gap: 6px;

      .types {
        .type-icon {
          width: 14px;
          height: 14px;
        }
      }

      .nations {
        display: flex;
        justify-content: center;
        gap: 1px;

        .nation {
          box-sizing: border-box;
          flex: 1;
          height: auto;
          border-radius: 5px;
          background: transparent;
          padding: 2px;

          .flag {
            flex: 1;
            width: 10px;
            max-width: 30px;
            min-width: auto;
            border-radius: 3px;
            pointer-events: none;
            user-select: none;
            filter: brightness(1.1);
          }

          @media (hover: hover) and (pointer: fine) {
            &:hover {
              background: transparent;

              .flag {
                filter: brightness(1.8);
              }
            }
          }

          &.active {
            background: var(--blue-thin-color);

            .flag {
              filter: brightness(1.8);
            }
          }
        }
      }
    }
  }

  &.modal-mode {
    .group-label {
      font-size: 16px;
    }

    .option {
      height: 28px;
      font-size: 16px;
    }

    .vehicle-options-row {
      --option-buttons-gap: 6px;
      --option-button-height: 28px;
      --option-button-font-size: 16px;
    }

    .levels {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }

    .group .vehicle-options {
      gap: 10px;

      .types .type-icon {
        width: 22px;
        height: 22px;
      }

      .nations {
        display: grid;
        grid-template-columns: repeat(6, minmax(0, 1fr));
        gap: 4px;

        .nation {
          height: 30px;

          .flag {
            flex: none;
            width: 100%;
            max-width: 38px;
          }
        }
      }
    }
  }
}
</style>
