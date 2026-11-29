<template>
  <section class="vehicle-filters">
    <div class="toolbar">
      <RegionSelector v-model:selected="regions" class="region-select" />

      <div class="primary-filter">
        <span class="label">Режим</span>
        <BattleModeSelector v-model="modes" :regions="regions" />
      </div>

      <div class="actions">
        <AdvancedFiltersButton v-model="expanded" :count="advancedCount" />
        <ToolbarButton :icon="ResetIcon" :disabled="!canReset" @click="reset" />
      </div>
    </div>

    <div v-show="expanded" class="advanced-filters">
      <div class="advanced-row">
        <span class="label">Карта</span>
        <ArenaSelectorBadges v-model="arenas" :game="arenaGame" :allow-team-selection="false" />
      </div>

      <div class="advanced-row">
        <span class="label">Взвод</span>
        <div class="variants">
          <button v-for="option in platoonOptions"
            :key="option.value"
            class="variant"
            :class="{ active: platoon === option.value, neutral: option.value === 'any' }"
            @click="platoon = option.value">{{ option.label }}</button>
        </div>
      </div>

      <div class="advanced-row">
        <span class="label">Результат</span>
        <div class="variants">
          <button v-for="option in resultOptions"
            :key="option.value"
            class="variant"
            :class="{ active: result === option.value, neutral: option.value === 'any' }"
            @click="result = option.value">{{ option.label }}</button>
        </div>
      </div>

      <div class="advanced-row">
        <span class="label">Уровни боя</span>
        <div class="variants">
          <button v-for="option in battleLevelOptions"
            :key="option.value"
            class="variant"
            :class="{ active: battleLevel === option.value, neutral: option.value === 'any' }"
            v-tooltip:battleLevel.bottom-float="battleLevelDescriptions[option.value]"
            @click="battleLevel = option.value">
            {{ option.label }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import ResetIcon from '@/assets/icons/reset.svg'
import ToolbarButton from '@/shared/ui/toolbarButton/ToolbarButton.vue'
import ArenaSelectorBadges from '@/shared/game/components/selectors/arena/ArenaSelectorBadges.vue'
import { regionToGame } from '@/shared/game/domain/wot'
import BattleModeSelector from '@/shared/game/components/selectors/battleMode/BattleModeSelector.vue'
import RegionSelector from '@/shared/game/components/selectors/region/RegionSelector.vue'
import AdvancedFiltersButton from '../../shared/filters/AdvancedFiltersButton.vue'
import { createVehicleFilters, type VehicleFilters } from './types'
import { useBadgeSelection } from '../../shared/filters/useBadgeSelection'

const filters = defineModel<VehicleFilters>({ required: true })
const expanded = ref(false)

const platoonOptions = [
  { value: 'any', label: 'Любой' },
  { value: 'solo', label: 'Без взвода' },
  { value: 'duo', label: '2 игрока' },
  { value: 'trio', label: '3 игрока' },
  { value: 'large', label: '4 и более' },
] as const

const resultOptions = [
  { value: 'any', label: 'Любой' },
  { value: 'win', label: 'Победа' },
  { value: 'loss', label: 'Поражение' },
  { value: 'draw', label: 'Ничья' },
] as const

const battleLevelOptions = [
  { value: 'any', label: 'Любые' },
  { value: 'same', label: 'Одноуровневый' },
  { value: 'top', label: 'В топе' },
  { value: 'middle', label: 'В середине' },
  { value: 'bottom', label: 'Внизу списка' },
] as const

const battleLevelDescriptions: Record<VehicleFilters['battleLevel'], string> = {
  any: 'Без ограничения по уровням участников боя',
  same: 'Все участники боя на технике того же уровня',
  top: 'Есть техника ниже уровнем, выше — нет',
  middle: 'Есть техника и ниже, и выше уровнем',
  bottom: 'Есть техника выше уровнем, ниже — нет',
}

function field<K extends keyof VehicleFilters>(key: K) {
  return computed({
    get: () => filters.value[key],
    set: (value: VehicleFilters[K]) => filters.value = { ...filters.value, [key]: value }
  })
}

const regions = field('regions')
const modes = field('battleModes')
const arenas = useBadgeSelection(field('arenas'))
const platoon = field('platoon')
const result = field('result')
const battleLevel = field('battleLevel')

const arenaGame = computed(() => {
  const games = new Set(filters.value.regions.map(regionToGame))
  return games.size === 1 ? [...games][0] : undefined
})

const advancedCount = computed(() => Number(arenas.value.size > 0) + [platoon.value, result.value, battleLevel.value]
  .filter(value => value !== 'any').length)

const canReset = computed(() => {
  const defaults = createVehicleFilters()
  return advancedCount.value > 0 || filters.value.battleModes.length !== 1 ||
    filters.value.battleModes[0] !== defaults.battleModes[0]
})

function reset() {
  filters.value = { ...createVehicleFilters(), regions: filters.value.regions }
}
</script>

<style scoped lang="scss">
@use '../../shared/filters/dataFilters.scss' as *;

.vehicle-filters {
  @include data-filters;

  .variants {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    min-height: var(--advanced-filter-height);
    gap: 5px;
  }

  .variant {
    display: flex;
    align-items: center;
    justify-content: center;
    height: var(--advanced-filter-height);
    padding: 0 10px;
    border: none;
    border-radius: 5px;
    background: rgba(255, 255, 255, 0.08);
    line-height: 1;
    font-size: 14px;
    white-space: nowrap;
    user-select: none;
    transition: background-color 0.07s;

    &:active {
      background: rgba(255, 255, 255, 0.2);
    }

    @media (hover: hover) and (pointer: fine) {
      &:hover {
        background: rgba(255, 255, 255, 0.2);
      }
    }

    &.active {
      background: var(--blue-color);

      &.neutral {
        background: rgba(255, 255, 255, 0.2);
      }
    }
  }

  @container content (max-width: 600px) {
    .variants {
      flex: 1 1 100%;
    }

    .variant {
      flex: 1 1 auto;
    }
  }
}
</style>
