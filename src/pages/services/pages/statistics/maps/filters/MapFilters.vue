<template>
  <section class="map-filters">
    <div class="toolbar">
      <RegionSelector v-model:selected="regions" class="region-select" />

      <div class="primary-filter">
        <span class="label">Режим</span>
        <BattleModeSelector v-model="battleModes" :regions />
      </div>

      <div class="actions">
        <AdvancedFiltersButton v-model="expanded" :count="advancedCount" />
        <ToolbarButton :icon="ResetIcon" :disabled="!canReset" @click="reset" />
      </div>
    </div>

    <div v-show="expanded" class="advanced-filters">
      <div class="advanced-row">
        <span class="label">Танки</span>
        <VehicleSelectorBadges v-model="selectedTanks" :game="tankGame" class="badge-select" />
      </div>

      <div class="advanced-row" :class="{ disabled: hasSelectedTanks }">
        <span class="label">Тип</span>
        <OptionButtons
          v-model:selected="tankTypes"
          :options="vehicleTypes"
          :disabled="hasSelectedTanks"
          class="tank-options">
          <template #default="{ option }">
            <VehicleTypeIcon :type="option" class="type-icon" />
          </template>
        </OptionButtons>
      </div>

      <div class="advanced-row" :class="{ disabled: hasSelectedTanks }">
        <span class="label">Уровень</span>
        <OptionButtons
          v-model:selected="tankLevels"
          :options="vehicleLevels"
          :disabled="hasSelectedTanks"
          class="tank-options levels mt-font">
          <template #default="{ option }">{{ romanNumberProcessor(option) }}</template>
        </OptionButtons>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import ResetIcon from '@/assets/icons/reset.svg'
import BattleModeSelector from '@/shared/game/components/selectors/battleMode/BattleModeSelector.vue'
import RegionSelector from '@/shared/game/components/selectors/region/RegionSelector.vue'
import VehicleSelectorBadges from '@/shared/game/components/selectors/vehicleSelector/VehicleSelectorBadges.vue'
import VehicleTypeIcon from '@/shared/game/components/vehicles/vehicleType/VehicleType.vue'
import { vehicleLevels, vehicleTypes } from '@/shared/game/domain/vehicles/types'
import { regionToGame } from '@/shared/game/domain/wot'
import ToolbarButton from '@/shared/ui/toolbarButton/ToolbarButton.vue'
import OptionButtons from '@/shared/uiKit/selection/OptionButtons.vue'
import { romanNumberProcessor } from '@/shared/utils/processors/processors'
import AdvancedFiltersButton from '../../shared/filters/AdvancedFiltersButton.vue'
import { useBadgeSelection } from '../../shared/filters/useBadgeSelection'
import { createMapFilters, type MapFilters } from './mapFilters'

const filters = defineModel<MapFilters>({ required: true })
const expanded = ref(false)
const defaultMode = createMapFilters().battleModes[0]

function field<Key extends keyof MapFilters>(key: Key) {
  return computed({
    get: () => filters.value[key],
    set: (value: MapFilters[Key]) => filters.value = { ...filters.value, [key]: value },
  })
}

const regions = field('regions')
const battleModes = field('battleModes')
const selectedTanks = useBadgeSelection(field('tankTags'))
const tankTypes = field('tankTypes')
const tankLevels = field('tankLevels')

const tankGame = computed(() => {
  const games = new Set(regions.value.map(regionToGame))
  return games.size === 1 ? games.values().next().value : undefined
})

const hasSelectedTanks = computed(() => selectedTanks.value.size > 0)
const advancedCount = computed(() => {
  if (hasSelectedTanks.value) return 1
  return Number(tankTypes.value.length > 0) + Number(tankLevels.value.length > 0)
})
const canReset = computed(() => advancedCount.value > 0
  || battleModes.value.length !== 1 || battleModes.value[0] !== defaultMode)

function reset() {
  filters.value = { ...createMapFilters(), regions: regions.value }
}
</script>

<style scoped lang="scss">
@use '../../shared/filters/dataFilters.scss' as *;

.map-filters {
  @include data-filters;

  .advanced-row.disabled {
    opacity: 0.45;
  }

  .badge-select :deep(.close) {
    height: var(--advanced-filter-height);
  }

  .tank-options {
    --option-button-min-width: 26px;
    --option-button-height: var(--advanced-filter-height);
    --option-button-padding: 0 4px;
  }

  .type-icon {
    width: 14px;
    height: 14px;
  }

  @container content (max-width: 600px) {
    .tank-options {
      --option-button-flex: 1 1 auto;
      flex-basis: 100%;
    }
  }

  @container content (max-width: 420px) {
    .levels {
      display: grid;
      grid-template-columns: repeat(6, minmax(28px, 1fr));
    }
  }
}
</style>
