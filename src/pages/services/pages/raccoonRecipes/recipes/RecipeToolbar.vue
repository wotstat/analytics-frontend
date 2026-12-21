<template>
  <div class="recipe-toolbar">
    <h2>
      Рецепты
      <span v-if="count !== undefined" class="count">{{ count.toLocaleString('ru-RU') }}</span>
    </h2>

    <RecipeSegmentedControl
      v-model="mode"
      :options="showFavorites ? recipeModes : baseModes"
      class="modes"
      v-slot="{ option }">
      <span v-if="option === 'verified'"
        class="label"
        v-verified-tooltip:recipeMode>
        {{ recipeModeDetails.verified.label }}
      </span>
      <span v-else
        class="label"
        v-tooltip:recipeMode="{ text: recipeModeDetails[option].description, class: 'raccoon-recipes-tooltip' }">
        <BookmarkIcon v-if="option === 'favorites'" />
        {{ recipeModeDetails[option].label }}
      </span>
    </RecipeSegmentedControl>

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
import { defineTooltip } from '@/shared/uiKit/tooltip/tooltip'
import RecipeSegmentedControl from '../utils/RecipeSegmentedControl.vue'
import RaidCountBadge from './raidCountBadge/RaidCountBadge.vue'
import {
  recipeModes, verifiedMixedRewardMinRaids, verifiedSameRewardMinRaids, type RecipeMode,
} from './modes/recipeModes'
import { recipeSortOptions, type RecipeSort } from './sort/sortRecipes'
import BookmarkIcon from './utils/bookmark.svg'

defineProps<{
  count?: number
  showGroupSimilar: boolean
  showFavorites: boolean
}>()

const mode = defineModel<RecipeMode>('mode', { required: true })
const groupSimilar = defineModel<boolean>('groupSimilar', { required: true })
const sort = defineModel<RecipeSort>('sort', { required: true })

const { DefineTooltip: DefineVerifiedTooltip, vTooltipTarget: vVerifiedTooltip } = defineTooltip()

const baseModes = recipeModes.filter(mode => mode !== 'favorites')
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
  favorites: {
    label: 'Избранное',
    description: 'Рецепты, которые вы сохранили в этом браузере.',
  },
}
</script>

<style scoped lang="scss">
@use '../utils/theme';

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
  container-type: inline-size;
  gap: 8px 16px;
  margin: 42px 0 16px;

  h2 {
    flex-basis: 100%;
    margin: 0;
    font-size: clamp(16px, 4.4vw, 19px);

    .count {
      margin-left: 3px;
      color: var(--raccoon-text-muted);
      font-size: 0.85em;
      font-weight: normal;
      font-variant-numeric: tabular-nums;
    }
  }

  .modes {
    --option-button-padding: 0;

    .label {
      display: flex;
      align-items: center;
      align-self: stretch;
      gap: 5px;
      padding: 0 7px;

      svg {
        width: 10px;
        fill: currentColor;
        color: var(--raccoon-bookmark);
      }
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

      &.is-hidden {
        visibility: hidden;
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

  // Оставляем место для «Избранного», чтобы первая закладка не сдвигала карточки.
  @container (width < 920px) {
    .modes {
      --option-button-flex: 1 0 auto;

      flex-basis: 100%;
    }

    .controls {
      flex-basis: 100%;
      justify-content: space-between;
      column-gap: 8px;
    }
  }

  @container (width < 560px) {
    .modes {
      --option-button-flex: 1 0 30%;

      .label {
        padding: 0;
      }
    }
  }

  @container (325px <= width < 440px) or (920px <= width < 1000px) {
    .sort > span {
      display: none;
    }
  }

  @container (width < 350px) {
    .modes {
      --option-button-font-size: 12px;
    }

    .controls .group-similar {
      font-size: 12px;
    }

    .options-select {
      --options-select-font-size: 13px;
    }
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
