<template>
  <div class="recipe-toolbar">
    <h2>Рецепты</h2>
    <OptionButtons
      v-model="mode"
      :options="recipeModes"
      class="recipe-modes"
      v-slot="{ option }">
      <span v-if="option === 'verified'" class="mode-label" v-verified-tooltip:recipeMode>
        {{ recipeModeDetails.verified.label }}
      </span>
      <span v-else
        class="mode-label"
        v-tooltip:recipeMode="recipeModeDetails[option].description">
        {{ recipeModeDetails[option].label }}
      </span>
    </OptionButtons>
    <span class="count">Всего: {{ count.toLocaleString('ru-RU') }}</span>
    <div class="controls">
      <Checkbox
        v-model="groupSimilar"
        class="group-similar"
        accent-color="#825438"
        checkmark-color="#fff0db">
        Группировать схожие
      </Checkbox>
      <div class="sort">
        <span>Сортировка</span>
        <OptionsSelect
          v-model="sort"
          :options="recipeSortOptions"
          align="right" />
      </div>
    </div>
  </div>

  <DefineVerifiedTooltip :arrow-size="7" :offset="7" :viewport-offset="popoverViewportOffset">
    <div class="text-tooltip verified-tooltip">
      <p>Рецепты полученные несколько раз</p>
      <dl>
        <dt>Всегда один результат</dt>
        <dd>от
          <RaidCountBadge :count="verifiedSameRewardMinRaids" />
        </dd>
        <dt>Результаты различаются</dt>
        <dd>от
          <RaidCountBadge :count="verifiedMixedRewardMinRaids" />
        </dd>
      </dl>
    </div>
  </DefineVerifiedTooltip>
</template>

<script setup lang="ts">
import { popoverViewportOffset } from '@/pages/shared/header/useAdditionalHeaderHeight'
import Checkbox from '@/shared/ui/checkbox/Checkbox.vue'
import OptionsSelect from '@/shared/ui/optionsSelect/OptionsSelect.vue'
import OptionButtons from '@/shared/uiKit/selection/OptionButtons.vue'
import { defineTooltip } from '@/shared/uiKit/tooltip/tooltip'
import RaidCountBadge from './raidCountBadge/RaidCountBadge.vue'
import { recipeModes, verifiedMixedRewardMinRaids, verifiedSameRewardMinRaids, type RecipeMode } from './modes/recipeModes'
import { recipeSortOptions, type RecipeSort } from './sort/sortRecipes'

defineProps<{ count: number }>()

const mode = defineModel<RecipeMode>('mode', { required: true })
const groupSimilar = defineModel<boolean>('groupSimilar', { required: true })
const sort = defineModel<RecipeSort>('sort', { required: true })
const { DefineTooltip: DefineVerifiedTooltip, vTooltipTarget: vVerifiedTooltip } = defineTooltip()

const recipeModeDetails = {
  recommended: {
    label: 'Рекомендации',
    description: 'Рецепты с техникой, экипажем и кастомизацией, улучшения оборудования и другие отобранные рецепты.',
  },
  mastered: {
    label: 'Освоенные',
    description: 'Рецепты, которые игра добавила в раздел «Освоенные».',
  },
  verified: {
    label: 'Проверенные',
  },
  all: {
    label: 'Все',
    description: 'Все записанные варианты результатов, включая случайные награды.',
  },
}
</script>

<style scoped lang="scss">
.recipe-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  margin: 42px 0 16px;

  h2 {
    margin: 0;
    font-size: 17px;
  }

  .count {
    color: #dec8b6;
    font-size: 13px;
  }

  .recipe-modes {
    --option-buttons-gap: 2px;
    --option-button-height: 26px;
    --option-button-padding: 0;
    --option-button-font-size: 13px;

    padding: 2px;
    border-radius: 7px;
    background: #1b1411a6;
    border: 1px solid #8254387a;

    :deep(.option) {
      background: transparent;
      color: #dec8b6;

      &.active {
        background: #70452f;
        color: #fff0db;
      }
    }

    .mode-label {
      display: grid;
      place-items: center;
      align-self: stretch;
      padding: 0 8px;
    }
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 4px 16px;
    margin-left: auto;
    color: #dec8b6;
    font-size: 13px;

    .group-similar {
      color: inherit;
    }
  }

  .sort {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .options-select {
    --options-select-background: #39251d;
    --options-select-active-background: #542d1b;

    color: #fff0db;
  }
}

.verified-tooltip {
  padding: 8px 10px;
  font-size: 13px;

  p {
    margin-bottom: 6px;
    padding-bottom: 6px;
    border-bottom: 1px solid #e9b38d29;
    font-weight: 600;
  }

  dl {
    display: grid;
    grid-template-columns: minmax(0, 1fr) max-content;
    gap: 5px 14px;
    margin: 0;
  }

  dt {
    color: #dec8b6;
  }

  dd {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 4px;
    margin: 0;
    white-space: nowrap;
  }
}
</style>
