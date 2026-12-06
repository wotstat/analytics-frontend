<template>
  <MetaCard
    class="loot-card"
    :class="{ stacked }"
    label="Мир танков"
    footer="Новогодние походы"
    :context>
    <template #background>
      <MetaCardBackground class="scene" palette="copper">
        <img :src="background" class="backdrop" alt="">
        <img v-if="stacked" :src="raccoon" class="raccoon" alt="Енот Матрас">
      </MetaCardBackground>
    </template>

    <template #content>
      <div class="layout" :class="{ 'align-bottom': outcomeCount === 4 }">
        <div class="overview">
          <h2>Рецепт <br v-if="!stacked">Енота Матраса</h2>
          <RecipeMetaStats class="stats" :recipe />
          <RecipeMetaCombination :ingredients="recipe.ingredients" />
        </div>

        <div class="loot-table">
          <table>
            <tbody>
              <tr v-for="(outcome, index) in visibleOutcomes" :key="index">
                <td>
                  <RecipeRewardList
                    class="rewards"
                    :rewards="outcome.rewards"
                    align-amounts
                    hide-single-amount />
                </td>
                <td class="chance mt-font">{{ formatOutcomeChance(outcome.raids, recipe.raids) }}</td>
              </tr>
            </tbody>
          </table>
          <p v-if="remainingOutcomes" class="remaining">
            Ещё {{ remainingOutcomes }} {{ countLocalize(remainingOutcomes, 'исход', 'исхода', 'исходов') }}
          </p>
        </div>
      </div>
    </template>
  </MetaCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { RenderContext } from '@/meta/utils'
import { countLocalize } from '@/shared/i18n/i18n'
import MetaCard from '@/shared/ui/meta/components/MetaCard.vue'
import MetaCardBackground from '@/shared/ui/meta/components/MetaCardBackground.vue'
import background from '../../background/raid.webp'
import raccoon from '../../filters/mascot/raid.webp'
import RecipeRewardList from '../../recipes/utils/RecipeRewardList.vue'
import { formatOutcomeChance } from '../../recipes/utils/recipeFormatting'
import RecipeMetaCombination from '../utils/RecipeMetaCombination.vue'
import RecipeMetaStats from '../utils/RecipeMetaStats.vue'
import type { RecipeMetaData } from '../utils/recipeMetaData'

const props = defineProps<{ recipe: RecipeMetaData, context?: RenderContext }>()
const maxOutcomes = 5

const outcomeCount = computed(() => props.recipe.outcomes.length)
const stacked = computed(() => outcomeCount.value === 2 || outcomeCount.value === 3)
const visibleOutcomes = computed(() => props.recipe.outcomes.slice(0, maxOutcomes))
const remainingOutcomes = computed(() => outcomeCount.value - visibleOutcomes.value.length)
</script>

<style scoped lang="scss">
@use '../../theme';

.loot-card {
  @include theme.palette;

  --meta-card-padding: 42px 60px 32px;
  color: var(--raccoon-text);

  &.stacked {
    gap: 24px;

    .layout {
      grid-template-columns: minmax(0, 660px);
      gap: 12px;
    }

    .overview {
      h2 {
        width: max-content;
        white-space: nowrap;
      }

      .stats {
        margin: 12px 0;
      }
    }

    .loot-table {
      td {
        padding-block: 6px;
      }

      tbody tr {
        height: 52px;
      }

      .rewards {
        --recipe-reward-icon-width: 52px;
        --recipe-reward-icon-height: 38px;
      }
    }
  }
}

.scene {
  background: #211613;

  .backdrop {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &::before {
    background: linear-gradient(180deg, #211613cc, #21161370 52%, #211613f2);
  }

  .raccoon {
    position: absolute;
    right: 12px;
    bottom: 44px;
    height: 82%;
    filter: drop-shadow(0 14px 28px #100905bf);
  }
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 478px) minmax(0, 1fr);
  align-items: center;
  gap: 42px;

  &.align-bottom {
    align-items: end;
  }
}

.overview {
  h2 {
    margin: 0;
    color: var(--raccoon-text);
    font-size: 62px;
    line-height: 1.02;
  }

  .stats {
    margin: 16px 0 22px;
  }
}

.loot-table {
  overflow: hidden;
  border: 1px solid #d59a6359;
  border-radius: 16px;
  background: linear-gradient(180deg, #39251df2, #241a16f7);

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 22px;
    line-height: 1.15;
  }

  td {
    padding: 7px 18px;
    text-align: start;
  }

  tbody tr {
    height: 64px;

    &+tr {
      border-top: 1px solid #e9b38d21;
    }

    &:nth-child(even) {
      background: #e9b38d08;
    }
  }

  .rewards {
    --recipe-reward-amount-size: 23px;
    --recipe-reward-icon-width: 60px;
    --recipe-reward-icon-height: 45px;
    --recipe-reward-icon-gap: 12px;

    :deep(.details > span) {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
  }

  .chance {
    width: 112px;
    text-align: end;
    color: var(--raccoon-accent-text);
    font-size: 28px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .remaining {
    margin: 0;
    padding: 12px 18px;
    border-top: 1px solid #e9b38d21;
    background: #e9b38d08;
    color: var(--raccoon-text-muted);
    text-align: center;
    font-size: 20px;
  }
}
</style>
