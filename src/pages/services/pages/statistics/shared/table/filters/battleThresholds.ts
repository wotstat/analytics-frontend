export const battleThresholds = [0, 20, 50, 100, 500, 1000] as const
export type BattleThreshold = typeof battleThresholds[number]
