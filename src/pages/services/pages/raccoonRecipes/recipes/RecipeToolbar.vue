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
        v-tooltip:recipeMode="{ text: recipeModeDetails[option].description, class: 'raccoon-recipes-tooltip' }">
        {{ recipeModeDetails[option].label }}
      </span>
    </OptionButtons>
    <span class="count" :class="{ 'is-hidden': count === undefined }">
      Всего: {{ count?.toLocaleString('ru-RU') }}
    </span>
    <div class="controls">
      <Checkbox
        v-model="groupSimilar"
        class="group-similar"
        :class="{ 'is-hidden': !showGroupSimilar }"
        accent-color="var(--raccoon-border)"
        checkmark-color="var(--raccoon-text)">
        Группировать схожие
      </Checkbox>
      <div class="sort">
        <span>Сортировка</span>
        <OptionsSelect
          v-model="sort"
          :options="recipeSortOptions"
          menu-class="raccoon-recipes-sort-menu"
          align="right" />
      </div>
    </div>
  </div>

  <DefineVerifiedTooltip
    class="raccoon-recipes-tooltip"
    :arrow-size="7"
    :offset="7"
    :viewport-offset="popoverViewportOffset">
    <div class="text-tooltip verified-tooltip">
      <p class="divider">Рецепты полученные несколько раз</p>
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

defineProps<{ count?: number, showGroupSimilar: boolean }>()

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
  changed: {
    label: 'Изменённые',
    description: 'Подтверждённые и возможные изменения шансов наград.',
  },
  all: {
    label: 'Все',
    description: 'Все записанные варианты результатов, включая случайные награды.',
  },
}
</script>

<style scoped lang="scss">
@use '../theme';

:global(#context-menu-root .raccoon-recipes-sort-menu) {
  --accent-color: #{theme.$accent};

  background-color: #39251df0;
  border-color: theme.$border;
  color: theme.$text;
}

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
    min-inline-size: 13ch;
    color: var(--raccoon-text-muted);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .is-hidden {
    visibility: hidden;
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
      color: var(--raccoon-text-muted);

      &.active {
        background: var(--raccoon-accent);
        color: var(--raccoon-text);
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
    color: var(--raccoon-text-muted);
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
    --options-select-background: var(--raccoon-surface);
    --options-select-active-background: var(--raccoon-surface-hover);

    color: var(--raccoon-text);
  }
}

.verified-tooltip {
  padding: 8px 10px;
  font-size: 13px;

  p {
    margin-bottom: 6px;
    padding-bottom: 6px;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    font-weight: 600;
  }

  dl {
    display: grid;
    grid-template-columns: minmax(0, 1fr) max-content;
    gap: 5px 14px;
    margin: 0;
  }

  dt {
    color: var(--raccoon-text-muted);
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
