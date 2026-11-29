import { battleMetricCatalog } from '../../../shared/battleMetrics/battleMetricCatalog'
import { formatMetricValue } from '../../../shared/columnSelector/utils/formatMetricValue'
import type { MetricTileDefinition } from '../../../shared/columnSelector/utils/metricPresentation'
import { vehicleBattleMetric } from './vehicleBattleMetric'
import { snapshotMetrics } from './snapshotMetrics'
import type { MetricCatalogSection, MetricCategory, MetricDefinition, MetricCatalogEntry } from '../utils/metricTypes'

const gameApiHelpText = 'Данные получены напрямую из игры и не связаны с модом. Показатели общие и не зависят от фильтров боёв (режима, карты, взвода и т. д.).'

const metricCatalog = [
  ...battleMetricCatalog.map(({ entries, ...section }) => ({
    ...section, entries: entries.map(vehicleBattleMetric),
  })),
  {
    title: 'Знаки классности', color: '#e4bf78', note: 'Данные из API игры', helpText: gameApiHelpText,
    entries: [
      snapshotMetrics('mastery', {
        label: 'Знак классности', color: '#e4bf78', headingColor: '#ffc45c', badgeTextColor: '#000', icon: 'mastery-percent',
        tables: { history: 'MasteryInfo', latest: 'MasteryInfoLatest' },
        percentiles: [1, 5, 10, 25, 50, 75, 80, 90, 95, 99, 100],
        icons: { 50: 'mastery-3', 80: 'mastery-2', 95: 'mastery-1', 99: 'mastery-m' },
        presets: [
          { percentile: 50, label: 'III степень' },
          { percentile: 80, label: 'II степень' },
          { percentile: 95, label: 'I степень' },
          { percentile: 99, label: 'Мастер' },
        ],
        defaultPercentile: 100,
      })
    ],
  },
  {
    title: 'Отметки на стволах орудий', color: '#7dcec0', note: 'Данные из API игры', helpText: gameApiHelpText,
    entries: [
      snapshotMetrics('marks', {
        label: 'Отметка', color: '#7dcec0', headingColor: '#52ddc6', badgeTextColor: '#000', icon: 'moe-percent',
        tables: { history: 'MoeInfo', latest: 'MoeInfoLatest' },
        percentiles: [0, 20, 40, 55, 65, 75, 85, 95, 100],
        icons: { 65: 'moe-1', 85: 'moe-2', 95: 'moe-3', 100: 'moe-4' },
        presets: [
          { percentile: 65, label: 'Первая' },
          { percentile: 85, label: 'Вторая' },
          { percentile: 95, label: 'Третья' },
        ],
        defaultPercentile: 100,
      })
    ],
  },
] as const satisfies readonly MetricCatalogSection[]

type EntryKeys<Entry> = Entry extends MetricCatalogEntry<infer Key> ? Key : never
export type Slot = EntryKeys<typeof metricCatalog[number]['entries'][number]>
export const availableSlots = Object.fromEntries(metricCatalog.flatMap(section =>
  section.entries.flatMap(entry => Object.entries(entry.metrics)))) as Record<Slot, MetricDefinition>

export const metricCategories: readonly MetricCategory<Slot>[] = metricCatalog.map(({ entries, ...section }) => ({
  ...section, tiles: entries.flatMap<MetricTileDefinition<Slot>>(entry => entry.tiles),
}))

const tilesByValue = new Map(metricCategories.flatMap(category =>
  category.tiles.flatMap(tile => tile.values.map(value => [value, tile] as const))))

export function metricTileFor(slot: Slot) {
  return tilesByValue.get(slot)!
}

export function formatSlotValue(slot: Slot, value: number | null | undefined, step: number | null = null) {
  return formatMetricValue(availableSlots[slot].format, value, step)
}

const slotOrder = Object.keys(availableSlots) as Slot[]

export function orderSlots(slots: readonly Slot[]): Slot[] {
  const selected = new Set(slots)
  return slotOrder.filter(slot => selected.has(slot))
}

// Порядок приоритета: сначала обрезаем набор по лимиту, затем упорядочиваем столбцы для отображения.
const defaultSlotOrder = [
  'battles', 'playerCount', 'winrate', 'damage', 'blocked', 'assist', 'duration',
  'kills', 'xp', 'spotted', 'survival', 'shots', 'mileage', 'lifeTime', 'damageReceived', 'assistRadio', 'assistTrack',
  'piercingEnemyHits', 'directEnemyHits'
] as const satisfies readonly Slot[]

export const defaultSlots: Slot[] = [...defaultSlotOrder]

export function defaultSlotsForLimit(limit: number): Slot[] {
  return orderSlots(defaultSlots.slice(0, limit))
}
