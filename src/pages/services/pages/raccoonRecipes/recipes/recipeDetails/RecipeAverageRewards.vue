<template>
  <section v-if="averages.length" class="average-rewards">
    <h2>В среднем за поход</h2>
    <ul class="rewards">
      <li v-for="reward in averages"
        :key="reward.key"
        class="reward"
        v-resource-tooltip:recipeAverageReward="reward">
        <GameResource v-if="reward.hasIcon"
          class="icon"
          :kind="reward.kind"
          :tag="reward.tag"
          :variant="reward.variant"
          vehicle-image-size="shop"
          hide-vehicle-name />
        <div class="reward-text">
          <div class="label">{{ reward.displayLabel }}</div>
          <b class="quantity mt-font">{{ reward.quantity }}</b>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { createNumberFormatter } from '@/shared/utils/processors/createNumberFormatter'
import GameResource from '../../resources/GameResource.vue'
import { compareResourceOrder, getResource, getResourceCategory, resourceFilterId } from '../../resources/resourceCatalog'
import { vResourceTooltip } from '../../resources/tooltip/resourceTooltip'
import type { RaidRecipe } from '../../utils/recipesQuery'

const props = defineProps<{ outcomes: readonly RaidRecipe[] }>()

const formatWhole = createNumberFormatter({ maximumFractionDigits: 0, groupSeparator: '\u00a0' })
const formatDecimal = createNumberFormatter({ maximumFractionDigits: 1 })
const formatFraction = createNumberFormatter({ minimumFractionDigits: 2, maximumFractionDigits: 2 })

function formatAverage(value: number) {
  if (value < 0.01) return '< 0.01'
  if (value < 1) return formatFraction(value)
  return value < 10 ? formatDecimal(value) : formatWhole(value)
}

const averages = computed(() => {
  const totalRaids = props.outcomes[0]?.totalRaids ?? 0
  if (totalRaids <= 0) return []

  const rewards = new Map<string, { kind: string, tag: string, variant: string, total: number }>()

  for (const { outcomeRaids, rewards: outcomeRewards } of props.outcomes) {
    if (outcomeRaids <= 0) continue

    for (const [kind, tag, amount, , , variant] of outcomeRewards) {
      // У аренды поле amount описывает срок, поэтому считаем выдачи аренды.
      const isRental = kind === 'rentedVehicle'
      const quantity = isRental ? 1 : Number(amount)
      if (!Number.isFinite(quantity) || quantity <= 0 || kind === 'removedVehicle') continue

      const rewardVariant = isRental ? '' : variant
      const key = JSON.stringify([kind, tag, rewardVariant])
      const reward = rewards.get(key)
      const total = quantity * outcomeRaids

      if (reward) {
        reward.total += total
        continue
      }

      rewards.set(key, { kind, tag, variant: rewardVariant, total })
    }
  }

  return [...rewards].map(([key, { kind, tag, variant, total }]) => {
    const resource = getResource(tag, kind, variant)
    const amount = formatAverage(total / totalRaids)
    const quantity = resource.isPremiumAccount ? `${amount} дн.` : amount

    const label = resource.label || tag || 'Неизвестный ресурс'
    let displayLabel = label
    if (kind === 'vehicleCompensation' || kind === 'itemCompensation') {
      const currency = variant.slice(variant.lastIndexOf(':') + 1)
      if (currency) displayLabel += ` · ${getResource(currency, 'currency').label}`
    }

    return {
      key,
      kind,
      tag,
      variant,
      label,
      description: resource.description,
      displayLabel,
      quantity,
      id: resourceFilterId(kind, tag, variant),
      category: getResourceCategory(kind, tag, resource),
      sortOrder: resource.sortOrder,
      hasIcon: Boolean(resource.icon || resource.vehicleName),
    }
  }).sort(compareResourceOrder)
})
</script>

<style scoped lang="scss">
.average-rewards {
  min-width: 0;

  h2 {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
  }

  .rewards {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 25px;
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
  }

  .reward {
    display: flex;
    align-items: center;
    min-width: 0;
    max-width: 100%;
    margin-left: -7px;
  }

  .reward-text {
    min-width: 0;
    line-height: 1.2;
  }

  .icon {
    flex: none;
    width: 52px;
    height: 39px;
  }

  .label,
  .quantity {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .label {
    color: var(--raccoon-text-muted);
    font-size: 12px;
  }

  .quantity {
    color: var(--raccoon-accent-text);
    font-size: 16px;
    font-variant-numeric: tabular-nums;
  }
}
</style>
