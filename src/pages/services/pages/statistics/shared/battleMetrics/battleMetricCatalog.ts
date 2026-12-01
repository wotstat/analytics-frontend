import { aggregationOrder } from '../columnSelector/utils/aggregations'
import type { MetricGroupPresentation } from '../columnSelector/utils/metricPresentation'
import { defineStatisticMetric, type StatisticMetric, type StatisticSlot } from './statisticMetric'
import { sampleExpressions } from './expressions'

const derivedColor = '#cfb6f6'

function average(column: string) {
  const valueCount = column === 'stunDuration'
  const countColumn = valueCount ? `${column}ValueCount` : 'battles'
  return {
    aggregations: aggregationOrder, column, valueCount,
    sql: `avgOrNull(stats.${column})`,
    dailySql: `sum(stats.${column}Sum) / nullIf(sum(stats.${countColumn}), 0)`,
  }
}

function ratio(numerator: string | string[], denominator: string | string[], multiplier = 1) {
  const sum = (columns: string | string[], suffix: string) => (Array.isArray(columns) ? columns : [columns]).map(column => `sum(stats.${column}${suffix})`).join(' + ')
  const expression = (suffix: string) => `${sum(numerator, suffix)} / nullIf(${sum(denominator, suffix)}, 0)${multiplier === 1 ? '' : ` * ${multiplier}`}`

  return {
    sql: expression(''), dailySql: expression('Sum'), aggregations: aggregationOrder, valueCount: true,
    color: derivedColor, headingColor: '#bd8de8', badgeTextColor: '#000',
  }
}

export const battleMetricCatalog = [
  {
    title: 'Общее', entries: [
      defineStatisticMetric('battles', { icon: 'battles', label: 'Бои', ...sampleExpressions.battles }),
      defineStatisticMetric('playerCount', { icon: 'player', label: 'Игроки', ...sampleExpressions.playerCount }),
      defineStatisticMetric('winrate', { icon: 'winrate', label: 'Победы', sql: "countIf(stats.result = 'win') / nullIf(count(), 0) * 100", dailySql: 'sum(stats.wins) / nullIf(sum(stats.battles), 0) * 100', format: 'percent' }),
      defineStatisticMetric('survival', { icon: 'hp', label: 'Выживаемость', sql: 'avgOrNull(stats.alive) * 100', dailySql: 'sum(stats.survived) / nullIf(sum(stats.battles), 0) * 100', format: 'percent' }),
      defineStatisticMetric('xp', { icon: 'xp', label: 'Опыт', defaultLabel: 'Средний опыт', ...average('xp') }),
      defineStatisticMetric('mileage', { icon: 'distance', label: 'Пройденная дистанция', ...average('mileage'), format: 'distance' }),
      defineStatisticMetric('lifeTime', { icon: 'lifetime', label: 'Время жизни', ...average('lifeTime'), format: 'time' }),
      defineStatisticMetric('duration', { icon: 'duration', label: 'Длительность боя', ...average('duration'), format: 'time' }),
    ],
  },
  {
    title: 'Основные', entries: [
      defineStatisticMetric('damage', { icon: 'dmg', label: 'Урон', defaultLabel: 'Средний урон', ...average('damageDealt') }),
      defineStatisticMetric('blocked', { icon: 'block', label: 'Заблокированный урон', ...average('damageBlockedByArmor') }),
      defineStatisticMetric('assist', { icon: 'assist', label: 'Содействие', defaultLabel: 'Среднее содействие', ...average('damageAssistedTotal') }),
      defineStatisticMetric('kills', { icon: 'kill', label: 'Уничтожения', defaultLabel: 'Средние уничтожения', ...average('kills'), format: 'decimal' }),
      defineStatisticMetric('spotted', { icon: 'discover', label: 'Обнаружено противников', ...average('spotted'), format: 'decimal' }),
    ],
  },
  {
    title: 'Содействие', entries: [
      defineStatisticMetric('assistRadio', { icon: 'assist-radio', label: 'Содействие по разведданным', ...average('damageAssistedRadio') }),
      defineStatisticMetric('assistTrack', { icon: 'assist-track', label: 'Содействие по гусеницам', ...average('damageAssistedTrack') }),
      defineStatisticMetric('assistStun', { icon: 'stun', label: 'Содействие по оглушению', ...average('damageAssistedStun') }),
      defineStatisticMetric('maxAssist', { icon: 'assist', label: 'Максимальный вид содействия', ...average('damageAssistedMax') }),
      defineStatisticMetric('damageForMarks', { icon: 'moe-dmg', label: 'Сумма для отметки', ...average('damageForMarks') }),
      defineStatisticMetric('damaged', { icon: 'tank-hit', label: 'Повреждено противников', ...average('damaged'), format: 'decimal' }),
      defineStatisticMetric('stunned', { icon: 'stun', label: 'Оглушено противников', ...average('stunned'), format: 'decimal' }),
      defineStatisticMetric('stunDuration', { icon: 'stun-duration', label: 'Время оглушения', ...average('stunDuration'), format: 'time' }),
    ],
  },
  {
    title: 'Сетап', entries: [
      defineStatisticMetric('higherTierEnemies', { icon: 'tank-upper', label: 'Противники выше уровнем', ...average('higherTierEnemies'), format: 'decimal' }),
      defineStatisticMetric('sameTierEnemies', { icon: 'tank-equal', label: 'Противники того же уровня', ...average('sameTierEnemies'), format: 'decimal' }),
      defineStatisticMetric('lowerTierEnemies', { icon: 'tank-lower', label: 'Противники ниже уровнем', ...average('lowerTierEnemies'), format: 'decimal' }),
    ],
  },
  {
    title: 'Стрельба', entries: [
      defineStatisticMetric('directEnemyHits', { icon: 'hits', label: 'Прямые попадания', ...average('directEnemyHits'), format: 'decimal' }),
      defineStatisticMetric('piercingEnemyHits', { icon: 'piercing', label: 'Пробития', ...average('piercingEnemyHits'), format: 'decimal' }),
      defineStatisticMetric('explosionHits', { icon: 'explosion-hits', label: 'Попадания осколками', ...average('explosionHits'), format: 'decimal' }),
      defineStatisticMetric('directHitsReceived', { icon: 'received-hits', label: 'Получено прямых попаданий', ...average('directHitsReceived'), format: 'decimal' }),
      defineStatisticMetric('piercingsReceived', { icon: 'received-piercing', label: 'Получено пробитий', ...average('piercingsReceived'), format: 'decimal' }),
      defineStatisticMetric('explosionHitsReceived', { icon: 'received-explosion-hits', label: 'Получено попаданий осколками', ...average('explosionHitsReceived'), format: 'decimal' }),
      defineStatisticMetric('shots', { icon: 'shots', label: 'Выстрелы', ...average('shots'), format: 'decimal' }),
    ],
  },
  {
    title: 'Прочность', entries: [
      defineStatisticMetric('maxHealth', { icon: 'hp-3', label: 'Начальная прочность', ...average('maxHealth') }),
      defineStatisticMetric('health', { icon: 'hp-1', label: 'Оставшаяся прочность', ...average('health') }),
      defineStatisticMetric('damageReceived', { icon: 'received-dmg', label: 'Полученный урон', ...average('damageReceived') }),
      defineStatisticMetric('damageReceivedFromInvisibles', { icon: 'dmg-from-invisible', label: 'Урон от незасвеченных', ...average('damageReceivedFromInvisibles') }),
    ],
  },
  {
    title: 'Производные · время', color: derivedColor, entries: [
      defineStatisticMetric('lifeTimeShare', {
        icon: 'lifetime', label: 'Доля времени жизни', headingLabel: '%', subtitle: 'Время жизни / длительность боя',
        ...ratio('lifeTime', 'duration', 100), format: 'percent',
      }),
      defineStatisticMetric('shotsPerLifeMinute', {
        icon: 'shots', label: 'Выстрелы в минуту жизни', headingLabel: '/мин', subtitle: 'Выстрелы / минуты жизни',
        ...ratio('shots', 'lifeTime', 60), format: 'decimal',
      }),
      defineStatisticMetric('damagePerLifeMinute', {
        icon: 'dmg', label: 'Урон в минуту жизни', headingLabel: '/мин', subtitle: 'Урон / минуты жизни',
        ...ratio('damageDealt', 'lifeTime', 60),
      }),
      defineStatisticMetric('assistPerLifeMinute', {
        icon: 'assist', label: 'Содействие в минуту жизни', headingLabel: '/мин', subtitle: 'Содействие / минуты жизни',
        ...ratio('damageAssistedTotal', 'lifeTime', 60),
      }),
    ],
  },
  {
    title: 'Производные · стрельба', color: derivedColor, entries: [
      defineStatisticMetric('directHitRate', {
        icon: 'hits', label: 'Доля прямых попаданий', headingLabel: '%', subtitle: 'Попадания / выстрелы',
        ...ratio('directEnemyHits', 'shots', 100), format: 'percent',
      }),
      defineStatisticMetric('penetrationRate', {
        icon: 'piercing', label: 'Пробития среди попаданий', headingLabel: '%', subtitle: 'Пробития / попадания',
        ...ratio('piercingEnemyHits', 'directEnemyHits', 100), format: 'percent',
      }),
      defineStatisticMetric('penetratingShotRate', {
        icon: 'piercing', label: 'Пробития на выстрел', headingLabel: '/В', subtitle: 'Пробития / выстрелы',
        ...ratio('piercingEnemyHits', 'shots', 100), format: 'percent',
      }),
      defineStatisticMetric('receivedPenetrationRate', {
        icon: 'received-piercing', label: 'Доля входящих пробитий', headingLabel: 'Вх.%', subtitle: 'Пробития / попадания',
        ...ratio('piercingsReceived', 'directHitsReceived', 100), format: 'percent',
      }),
    ],
  },
  {
    title: 'Производные · урон и прочность', color: derivedColor, entries: [
      defineStatisticMetric('damageExchangeRatio', {
        icon: 'dmg', label: 'Отношение урона', headingLabel: 'Н/П', subtitle: 'Нанесённый / полученный',
        ...ratio('damageDealt', 'damageReceived'), format: 'decimal',
      }),
      defineStatisticMetric('damageToHealthRatio', {
        icon: 'dmg', label: 'Урон к собственной прочности', headingLabel: '/HP', subtitle: 'Урон / начальная прочность',
        ...ratio('damageDealt', 'maxHealth'), format: 'decimal',
      }),
      defineStatisticMetric('blockedDamageShare', {
        icon: 'block', label: 'Доля заблокированного урона', headingLabel: '%', subtitle: 'Блок / (блок + полученный урон)',
        ...ratio('damageBlockedByArmor', ['damageBlockedByArmor', 'damageReceived'], 100), format: 'percent',
      }),
      defineStatisticMetric('remainingHealthShare', {
        icon: 'hp-1', label: 'Оставшаяся прочность, %', headingLabel: '%', subtitle: 'Остаток / начальная прочность',
        ...ratio('health', 'maxHealth', 100), format: 'percent',
      }),
      defineStatisticMetric('invisibleDamageShare', {
        icon: 'dmg-from-invisible', label: 'Доля урона от незасвеченных', headingLabel: '%', subtitle: 'От незасвеченных / весь урон',
        ...ratio('damageReceivedFromInvisibles', 'damageReceived', 100), format: 'percent',
      }),
      defineStatisticMetric('assistShare', {
        icon: 'assist', label: 'Доля содействия', headingLabel: '%', subtitle: 'Содействие / (урон + содействие)',
        ...ratio('damageAssistedTotal', ['damageDealt', 'damageAssistedTotal'], 100), format: 'percent',
      }),
    ],
  },
] as const satisfies readonly (MetricGroupPresentation & { entries: readonly StatisticMetric<string, string>[] })[]

export type BattleMetricDefinition = typeof battleMetricCatalog[number]['entries'][number]
export type BattleMetricSlot = BattleMetricDefinition['slots'][number]['key']

export const battleMetricSlots = Object.fromEntries(battleMetricCatalog.flatMap(section =>
  section.entries.flatMap(entry => entry.slots.map(slot => [slot.key, slot])))) as Record<BattleMetricSlot, StatisticSlot<BattleMetricSlot>>
