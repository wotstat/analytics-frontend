<template>
  <div class="variants nice-scrollbar">
    <table>
      <thead>
        <tr>
          <th class="ingredient">Вариант</th>
          <th class="raids">Походы</th>
          <th v-for="column in columns"
            :key="column.key"
            :class="{ 'group-start': column.groupStart }">
            <div class="rewards">
              <span v-for="(reward, index) in column.rewards"
                :key="index"
                class="reward"
                v-resource-tooltip:seriesReward="{ ...reward, disabled: false }">
                <GameResource
                  :tag="reward.tag"
                  :kind="reward.kind"
                  :variant="reward.variant"
                  hide-vehicle-name />
                <b v-if="reward.quantity" class="mt-font">{{ reward.quantity }}</b>
              </span>
            </div>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="{ part, recipe, matches, cells, to } in rows"
          :key="part.id"
          class="variant"
          :class="{ selected: current.part === part, mastered: recipe?.mastered }">
          <th class="ingredient">
            <button
              type="button"
              class="part"
              :disabled="!matches"
              v-tooltip:seriesPart="{ text: part.label, class: 'raccoon-recipes-tooltip', disabled: !group.sameType }"
              @click="emit('select', part.id)">
              <GameResource
                :tag="part.tag"
                :kind="part.resource[0]"
                :variant="part.resource[5]" />
              <span v-if="group.sameType" class="mt-font">{{ part.quantity }}</span>
              <span v-else>{{ part.label }}</span>
            </button>
            <span v-if="!recipe" class="unchecked">{{ matches ? 'Не проверено' : 'Вне фильтра' }}</span>
          </th>
          <template v-if="recipe">
            <td class="raids">
              <RouterLink :to>
                <RaidCountBadge :count="recipe.raids" :is-mastered="recipe.mastered" exact />
              </RouterLink>
            </td>
            <td v-for="{ key, count, duration, groupStart } in cells"
              :key="key"
              :class="{ 'group-start': groupStart, frequency: count }"
              :style="{ '--share': count / recipe.raids }">
              <RouterLink v-if="count"
                :to
                class="mt-font"
                @click="closeTooltip('seriesCount')"
                v-tooltip:seriesCount="{
                  text: `Походы с наградой · ${count.toLocaleString('ru-RU')} из ${recipe.raids.toLocaleString('ru-RU')}`,
                  class: 'raccoon-recipes-tooltip',
                }">
                <span>{{ formatFrequency(count, recipe.raids) }}</span>
                <span v-if="duration" class="duration">{{ duration }}</span>
              </RouterLink>
              <span v-else class="absent">—</span>
            </td>
          </template>
          <td v-else :colspan="columns.length + 1"></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { closeTooltip } from '@/shared/uiKit/tooltip/tooltip'
import RaidCountBadge from '../../recipes/raidCountBadge/RaidCountBadge.vue'
import { formatOutcomeChance } from '../../recipes/utils/recipeFormatting'
import GameResource from '../../resources/GameResource.vue'
import {
  compareResourceOrder, formatRecipeResource, getResource, getResourceCategory, resourceFilterId,
} from '../../resources/resourceCatalog'
import { vResourceTooltip } from '../../resources/tooltip/resourceTooltip'
import { useRecipeLocation } from '../../utils/recipeUrl'
import type { RaidResource } from '../../utils/recipesQuery'
import { durationRange } from '../utils/catalog'
import type { Series } from './series'

const props = defineProps<{ group: Series, current: Series['items'][number] }>()

const emit = defineEmits<{ select: [partId: number] }>()
const recipeLocation = useRecipeLocation()

function formatFrequency(raids: number, total: number) {
  if (raids * 1000 < total) return '<0.1%'
  return formatOutcomeChance({ raids, total })
}

const firstRewards = ['credits', 'freeXP', 'xp', 'tankmenXP']

function columnReward(reward: RaidResource) {
  const [kind, tag, amount, , , variant] = reward
  const resource = getResource(tag, kind, variant)
  const priority = firstRewards.indexOf(tag)

  return {
    ...formatRecipeResource(reward),
    id: resourceFilterId(kind, tag, variant),
    category: getResourceCategory(kind, tag, resource),
    sortOrder: resource.sortOrder,
    priority: priority < 0 ? firstRewards.length : priority,
    amount: Number(amount),
  }
}

type Reward = ReturnType<typeof columnReward>

function compareRewards(a: Reward, b: Reward) {
  return a.priority - b.priority || compareResourceOrder(a, b) || a.amount - b.amount
}

type Column = {
  key: string
  rewards: Reward[]
  results: Map<number, { count: number, min: number, max: number }>
}

const columns = computed(() => {
  const byReward = new Map<string, Column>()

  for (const { part, recipe } of props.group.items) {
    if (!recipe) continue

    for (const [rewards, , count, time] of recipe.outcomes) {
      // Совместная награда — один результат независимо от порядка предметов.
      const key = rewards.map(reward => JSON.stringify(reward)).sort().join(',')
      let column = byReward.get(key)
      if (!column) {
        column = { key, rewards: rewards.map(columnReward).sort(compareRewards), results: new Map() }
        byReward.set(key, column)
      }

      const result = column.results.get(part.id) ?? { count: 0, min: Infinity, max: 0 }
      result.count += count
      if (time > 0) {
        result.min = Math.min(result.min, time)
        result.max = Math.max(result.max, time)
      }
      column.results.set(part.id, result)
    }
  }

  return [...byReward.values()].sort((a, b) => {
    const [left] = a.rewards
    const [right] = b.rewards
    if (!left || !right) return b.rewards.length - a.rewards.length
    return compareRewards(left, right) || b.results.size - a.results.size
  }).map((column, index, sorted) => ({
    ...column,
    groupStart: index > 0 && sorted[index - 1].rewards[0]?.id !== column.rewards[0]?.id,
  }))
})

const rows = computed(() => props.group.items.map(item => ({
  ...item,
  to: recipeLocation(item.recipe?.recipeId),
  cells: columns.value.map(({ key, results, groupStart }) => {
    const result = results.get(item.part.id)
    return {
      key,
      groupStart,
      count: result?.count ?? 0,
      duration: result && durationRange(result.min, result.max),
    }
  }),
})))
</script>

<style scoped lang="scss">
.variants {
  min-height: 0;
  overflow: auto hidden;
  scrollbar-width: thin;
  scrollbar-color: var(--raccoon-border) transparent;
}

table {
  margin-top: 10px;
  width: 100%;
  border-spacing: 0;
  white-space: nowrap;
  font-size: 12px;
  line-height: 1.25;
  color: var(--raccoon-text-muted);
  font-variant-numeric: tabular-nums;
}

th, td {
  border-top: 1px solid #e9b38d24;
  padding: 3px 4px;
  text-align: center;
  font-weight: normal;
}

thead th {
  height: 32px;
  background: #1d130f55;
}

td a:focus { outline: none; }

.group-start { box-shadow: inset 1px 0 #e9b38d2e; }

.ingredient {
  position: sticky;
  left: 0;
  z-index: 1;
  width: 1%;
  padding: 0;
  background: #302019;
  box-shadow: 4px 0 6px -4px #160c08aa;
  text-align: left;
}

thead .ingredient, .part { padding: 1px 14px 1px 8px; }

.part {
  width: 100%;
  min-width: max-content;
  font: inherit;

  &:enabled:hover { background: #d78c4321; }
  &:disabled { cursor: default; opacity: 0.45; }
}

.raids {
  width: 1%;
  padding-inline: 8px 14px;
}

.selected .ingredient {
  background: #442d1f;
}

.part, .reward, .rewards {
  display: flex;
  gap: 1px;
  align-items: center;
  color: var(--raccoon-text);

  .resource {
    flex: none;
    width: 32px;
    height: 32px;
  }
}

.part span:last-child {
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rewards {
  justify-content: center;
  gap: 6px;
}

.reward {
  cursor: help;

  b { color: var(--raccoon-accent-text); }
}

.mt-font { font-size: 14px; }

.frequency {
  position: relative;
  color: var(--raccoon-accent-text);
  background: rgb(223 144 73 / calc(0.04 + var(--share) * 0.18));

  a {
    display: flex;
    align-items: center;
    justify-content: center;
    column-gap: 6px;
    min-width: 42px;
    min-height: 28px;
    line-height: 1.1;
    font-weight: bold;
    color: inherit;

    &::after {
      content: '';
      position: absolute;
      inset: 0;
    }
  }

  &:hover {
    color: var(--raccoon-text);
    background: #d78c434d;
  }

  .duration {
    font-size: 12px;
    font-weight: normal;
    opacity: 0.8;
  }

  .mastered & {
    color: var(--raccoon-mastered);
    background: #91c87421;

    &:hover { background: #91c8744d; }
  }
}

.raids a:hover { filter: brightness(1.15); }

.unchecked {
  position: absolute;
  left: calc(100% + 8px);
  top: 50%;
  translate: 0 -50%;
}

.absent { color: #947561; }

@container series (width < 900px) {
  .frequency a { flex-direction: column; }
  .part span:last-child { max-width: 140px; }
}

@container series (width < 600px) {
  .variants { margin-inline: -8px; }
  thead .ingredient, .part, .raids { padding-inline: 5px; }
  th, td { padding-inline: 2px; }
  .part span:last-child { max-width: 72px; }
  .frequency a { min-width: 35px; }
  .mt-font { font-size: 13px; }

  .reward {
    flex-direction: column;
    gap: 0;

    b { margin-top: -3px; }
  }
}
</style>
