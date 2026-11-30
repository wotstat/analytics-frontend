<template>
  <div class="vehicle-popup">
    <header class="vehicle-popup-header">
      <div class="title-row">
        <h2 class="panel-header-title">Выбор техники</h2>
        <ToolbarButton
          :icon="Reload"
          class="reset"
          variant="round"
          :disabled="!shouldVisibleReset"
          @click="reset" />
      </div>

      <div class="types mt-font">
        <template v-if="!fixedGame">
          <button class="type selectable" @click="preferredGameOrDefault = 'mt'"
            :class="currentGame === 'mt' ? 'active' : ''">
            Lesta
          </button>
          <button class="type selectable" @click="preferredGameOrDefault = 'wot'"
            :class="currentGame === 'wot' ? 'active' : ''">
            WG
          </button>
          <div class="vr"></div>
        </template>
        <OptionButtons v-model:selected="currentTypes" :options="vehicleTypes" class="type-options">
          <template #default="{ option }">
            <VehicleTypeComponent :type="option" class="icon" />
          </template>
        </OptionButtons>
      </div>

      <div class="nations mt-font">
        <button v-for="nation in availableNations"
          class="nation selectable"
          v-tooltip:vehicleFilters.top-float="{ text: nationNames[nation], delay: 500 }"
          :class="currentNations.has(nation) ? 'active' : ''"
          @click="e => selectNation(e, nation)">
          <NationComponent :nation="nation" class="flag" />
        </button>
      </div>

      <OptionButtons v-model:selected="currentLevels" :options="vehicleLevels" class="levels mt-font">
        <template #default="{ option }">{{ romanNumberProcessor(option) }}</template>
      </OptionButtons>

      <SearchLine v-model="currentSearch" autofocus />
    </header>

    <div class="vehicle-popup-content">
      <VehicleTable
        :display-sections="tankToDisplay"
        ref="vehicleTable"
        v-model:name-variant="nameVariant"
        v-model:selected="selectedVehicles"
        :game="currentGame" />

      <div class="loading" v-if="status === loading">
        <Loader />
      </div>
      <div class="empty-list" v-else-if="isErrorStatus(status)">
        <h5>Не удалось загрузить список техники</h5>
      </div>
      <div class="empty-list" v-else-if="tankToDisplay.length === 0">
        <h5>Танков не найдено</h5>
        <button v-if="shouldVisibleReset" @click="reset">Очистить фильтр</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { isErrorStatus, loading, success, type Status } from '@/db'
import { tankTagToReadable } from '@/shared/i18n/i18n'
import { createVehicleNameFilter } from '@/shared/game/components/vehicles/vehicleSearch'
import { compareIntervals } from '@/shared/uiKit/highlightString/highlightUtils'
import { useLocalStorage } from '@vueuse/core'
import Loader from '@/shared/ui/loaders/loader/Loader.vue'
import ToolbarButton from '@/shared/ui/toolbarButton/ToolbarButton.vue'

import VehicleTable from './VehicleTable.vue'
import { vehicleCategories } from './vehicleCategories'

import Reload from '@/assets/icons/reset.svg'
import VehicleTypeComponent from '@/shared/game/components/vehicles/vehicleType/VehicleType.vue'
import NationComponent from '@/shared/game/components/vehicles/nation/Nation.vue'
import SearchLine from '../components/searchLine/SearchLine.vue'
import { preferredGameOrDefault } from '@/shared/global/globalPreferred'
import { isLiveRegion, type QueryRegion } from '@/shared/game/domain/region/regions'
import { vehicleCatalog, vehiclesForSelection, type CatalogVehicle } from '@/shared/game/domain/vehicles/catalog'
import { mtNations, wotNations, nationNames, nations, nationsIndexes, Nation } from '@/shared/game/domain/vehicles/nations'
import { vehicleLevels, vehicleTypes, type VehicleListMode, type VehicleType } from '@/shared/game/domain/vehicles/types'
import { gameToRegion, regionToGame, type GameVendor } from '@/shared/game/domain/wot'
import { selectOptionWithModifiers } from '@/shared/uiKit/selection/selectOptionWithModifiers'
import OptionButtons from '@/shared/uiKit/selection/OptionButtons.vue'
import { romanNumberProcessor } from '@/shared/utils/processors/processors'

const vehicleTable = useTemplateRef<InstanceType<typeof VehicleTable>>('vehicleTable')

const currentSearch = ref('')
const currentLevels = ref<number[]>([])
const currentTypes = ref<VehicleType[]>([])
const currentNations = ref(new Set<Nation>())
const nameVariant = useLocalStorage<'full' | 'short'>('preferred-vehicle-name-variant', 'full')

type VehicleOption = Pick<CatalogVehicle, 'type' | 'tag' | 'level' | 'short' | 'name' | 'region'>
  & Partial<Pick<CatalogVehicle, 'hasBattleResults' | 'hasRandomBattles'>>

const props = withDefaults(defineProps<{
  game?: GameVendor
  regions?: readonly QueryRegion[]
  vehicles?: VehicleListMode
  tankList?: readonly VehicleOption[]
}>(), { vehicles: 'visible' })

const selectedVehicles = defineModel<Set<string>>({ required: true })
const selectedLiveRegions = computed(() => props.regions?.filter(isLiveRegion))
const fixedGame = computed(() => {
  if (props.game) return props.game
  const games = new Set(selectedLiveRegions.value?.map(regionToGame))
  return games.size === 1 ? games.values().next().value : undefined
})
const currentGame = computed(() => fixedGame.value ?? preferredGameOrDefault.value)
const defaultRegion = computed(() => gameToRegion(currentGame.value))
const availableNations = computed(() => currentGame.value === 'mt' ? mtNations : wotNations)

const status = computed<Status>(() => {
  if (selectedLiveRegions.value?.length === 0) return success
  if (props.tankList?.length === 0) return loading
  return props.tankList ? success : vehicleCatalog.value.status
})

const regionalTankList = computed(() => {
  const tankList = props.tankList ?? vehiclesForSelection.value.filter(tank => props.vehicles === 'all' || tank.hasBattleResults)
  const regions = new Set<string>(selectedLiveRegions.value?.filter(region => regionToGame(region) === currentGame.value) ?? [defaultRegion.value])
  const byTag = new Map<string, VehicleOption>()
  for (const tank of tankList) {
    if (!regions.has(tank.region)) continue
    if (!byTag.has(tank.tag) || tank.region === defaultRegion.value) byTag.set(tank.tag, tank)
  }
  return [...byTag.values()]
})

const preparedTankList = computed(() => {
  return regionalTankList.value.map(tank => {
    const shortName = tank.short || tankTagToReadable(tank.tag)
    const name = tank.name || tankTagToReadable(tank.tag)

    return {
      tag: tank.tag,
      level: tank.level,
      nation: tank.tag.split(':')[0] as Nation,
      type: tank.type,
      shortName,
      name,
      hasBattleResults: tank.hasBattleResults,
      hasRandomBattles: tank.hasRandomBattles,
    }
  })
})

const groupedList = computed(() => {
  type Data = typeof preparedTankList.value
  const random: Data = []
  const uncategorizedWithResults: Data = []
  const other: Data = []
  const categories = vehicleCategories.map(category => ({ ...category, data: [] as Data }))

  for (const tank of preparedTankList.value) {
    const category = categories.find(({ matches }) => matches(tank.tag))
    if (category) category.data.push(tank)
    else if (tank.hasRandomBattles) random.push(tank)
    else if (tank.hasBattleResults || props.tankList) uncategorizedWithResults.push(tank)
    else other.push(tank)
  }

  const groups = [
    { header: 'Доступные в случайных боях', data: random },
    ...categories.map(({ header, data }) => ({ header, data })),
    { header: props.tankList ? 'Техника' : 'Игровая техника', data: uncategorizedWithResults },
  ]
  if (props.vehicles === 'all') groups.push({ header: 'Прочая техника', data: other })
  return groups
})

const tankToDisplay = computed(() => {
  const currentLevelsCached = new Set(currentLevels.value)
  const currentTypesCached = new Set(currentTypes.value)
  const currentNationsCached = new Set(currentNations.value)
  const currentSearchCached = currentSearch.value.trim()
  const matchVehicle = createVehicleNameFilter(currentSearchCached)

  const hasLevels = currentLevelsCached.size > 0
  const hasTypes = currentTypesCached.size > 0
  const hasNations = currentNationsCached.size > 0

  const filteredGroups = groupedList.value.map(tankList => {
    const prefiltered = tankList.data
      .filter(t =>
        (!hasLevels || currentLevelsCached.has(t.level)) &&
        (!hasTypes || (t.type !== 'unknown' && currentTypesCached.has(t.type))) &&
        (!hasNations || currentNationsCached.has(t.nation))
      )

    const filtered = prefiltered.flatMap(tank => {
      const highlighted = matchVehicle(nameVariant.value == 'full' ? tank.name : tank.shortName)
      return highlighted ? [{ ...tank, highlighted }] : []
    })

    function compare(a: typeof filtered[number], b: typeof filtered[number]) {
      if (a.level !== b.level) return b.level - a.level
      if (a.nation !== b.nation) {
        const aIndex = nationsIndexes.get(a.nation as any) ?? 0
        const bIndex = nationsIndexes.get(b.nation as any) ?? 0
        return aIndex - bIndex
      }
      return a.highlighted.text.localeCompare(b.highlighted.text)
    }

    function sorted() {
      if (currentSearchCached) return filtered.sort((a, b) => {
        const comp = compareIntervals(a.highlighted.intervals, b.highlighted.intervals)
        if (comp !== 0) return comp
        const lc = a.highlighted.text.localeCompare(b.highlighted.text)
        if (lc !== 0) return lc
        return compare(a, b)
      })

      return filtered.sort((a, b) => compare(a, b))
    }

    return {
      header: tankList.header,
      data: sorted()
    }
  })

  return filteredGroups
    .filter(tankList => tankList.data.length > 0)
    .map(t => ({
      header: t.header,
      lines: t.data
    }))
})

const shouldVisibleReset = computed(() => currentLevels.value.length > 0 || currentTypes.value.length > 0
  || currentNations.value.size > 0 || currentSearch.value !== '')

function selectNation(event: MouseEvent, nation: Nation) {
  const options = event.altKey ? availableNations.value : nations
  currentNations.value = new Set(selectOptionWithModifiers([...currentNations.value], nation, options, event))
}

function reset() {
  currentLevels.value = []
  currentTypes.value = []
  currentNations.value.clear()
  currentSearch.value = ''
}

</script>

<style scoped lang="scss">
.vehicle-popup {
  display: flex;
  flex: 0 1 auto;
  flex-direction: column;
  width: 100%;
  min-height: 0;
}

.vehicle-popup-header {
  box-sizing: border-box;
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  min-width: 0;
  padding: 14px;

  .title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;

    .reset {
      transition: background-color 0.2s, opacity 0.2s;

      &:disabled {
        opacity: 0;
        pointer-events: none;
      }
    }
  }

  button {
    border: none;
  }

  .selectable {
    background-color: rgba(255, 255, 255, 0.08);
    border-radius: 5px;
    cursor: pointer;
    user-select: none;
    transition: background-color 0.07s;

    &:hover {
      background-color: rgba(255, 255, 255, 0.2);
    }

    &.active {
      background-color: var(--blue-color);
    }
  }

  .levels {
    --option-buttons-wrap: nowrap;
    --option-button-flex: 1;
    --option-button-padding: 0 5px;
  }

  .nations {
    display: flex;
    gap: 1px;
    margin: -2px;
    height: 20px;

    .nation {
      display: flex;
      align-items: center;
      justify-content: center;
      flex: 1;
      border-radius: 5px;
      padding: 2px;
      background-color: transparent;

      .flag {
        flex: 1;
        min-width: auto;
        width: 10px;
        user-select: none;
        pointer-events: none;
        border-radius: 3px;
        transition: filter 0.1s;
        filter: brightness(1.1)
      }

      &:hover {
        .flag {
          filter: brightness(1.8)
        }
      }

      &.active {
        background-color: var(--blue-thin-color);

        .flag {
          filter: brightness(1.8);
        }
      }
    }
  }

  .types {
    display: flex;
    gap: 5px;
    justify-content: center;

    .type-options {
      --option-button-flex: 1;
      display: contents;

      .icon {
        height: 14px;
      }
    }

    .vr {
      width: 1px;
      background-color: rgba(255, 255, 255, 0.1);
    }

    .type {
      display: flex;
      flex: 1;
      align-items: center;
      justify-content: center;
      height: 22px;
      padding: 0 10px;
      line-height: 1;
      font-size: 14px;
    }
  }
}

.vehicle-popup-content {
  box-sizing: border-box;
  position: relative;
  display: flex;
  flex: 0 1 auto;
  flex-direction: column;
  width: 100%;
  min-height: 0;
  overflow: hidden;
  padding: 0 14px;

  .loading,
  .empty-list {
    position: absolute;
    inset: 30px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }

  .empty-list {
    h5 {
      margin: 0;
      font-size: 1em;
    }

    button {
      background-color: transparent;
      color: var(--blue-thin-color);
      font-size: 14px;
      border: none;
      transition: color 0.2s;

      &:hover {
        color: var(--blue-thin-color-hover);
      }
    }
  }
}
</style>
