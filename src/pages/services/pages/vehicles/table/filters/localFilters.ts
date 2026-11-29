import type { Nation } from '@/shared/game/domain/vehicles/nations'
import type { VehicleType } from '@/shared/game/domain/vehicles/types'

import { vehicleLevels as gameVehicleLevels } from '@/shared/game/domain/vehicles/types'
import type { BattleThreshold } from '../../../shared/table/filters/battleThresholds'

export const vehicleLevels = [...gameVehicleLevels]
export const playerThresholds = [0, 10, 30, 50, 100, 500] as const
export type PlayerThreshold = typeof playerThresholds[number]

export const DEFAULT_MIN_BATTLES: BattleThreshold = 50
export const DEFAULT_MIN_PLAYERS: PlayerThreshold = 30
export const DEFAULT_ONLY_ACTUAL = true

export type LocalVehicleFilters = {
  levels: number[]
  nations: Nation[]
  types: VehicleType[]
  onlyActual: boolean
  minBattles: BattleThreshold
  minPlayers: PlayerThreshold
}

export function createLocalVehicleFilters(): LocalVehicleFilters {
  return {
    levels: [],
    nations: [],
    types: [],
    onlyActual: DEFAULT_ONLY_ACTUAL,
    minBattles: DEFAULT_MIN_BATTLES,
    minPlayers: DEFAULT_MIN_PLAYERS,
  }
}
