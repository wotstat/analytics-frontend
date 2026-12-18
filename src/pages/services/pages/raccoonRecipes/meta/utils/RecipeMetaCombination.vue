<template>
  <div class="recipe-combination">
    <template v-for="(item, index) in items" :key="index">
      <span v-if="index > 0" class="operator">
        {{ index === ingredients.length ? '=' : '+' }}
      </span>
      <div class="item">
        <GameResource
          class="picture"
          :kind="item[0]"
          :tag="item[1]"
          :amount="item[2] === '1' ? undefined : item[2]"
          :variant="item[5]"
          center-quantity />
      </div>
    </template>
    <template v-if="rewards?.length === 0">
      <span class="operator">=</span>
      <span class="empty">Награда не распознана</span>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import GameResource from '../../resources/GameResource.vue'
import type { RaidResource } from '../../utils/recipesQuery'

const props = defineProps<{ ingredients: readonly RaidResource[], rewards?: readonly RaidResource[] }>()
const items = computed(() => [...props.ingredients, ...(props.rewards ?? [])])
</script>

<style scoped lang="scss">
@use '../../utils/theme';

.recipe-combination {
  $icon-height: var(--recipe-combination-icon-height, 96px);

  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 18px 16px;
  border: 1px solid #d59a634d;
  border-radius: 16px;
  background: url('../../recipes/recipeCard/recipe-pattern.png') center top / 100% auto no-repeat,
    theme.$card-gradient;
  color: var(--raccoon-text);

  .item,
  .empty {
    flex: 1 1 0;
    min-width: 0;
  }

  .item {
    display: grid;
    justify-items: center;
  }

  .picture {
    --resource-quantity-font-size: var(--recipe-combination-quantity-size, 24px);
    --resource-quantity-margin-bottom: 0px;

    width: min(100%, 158px);
    height: $icon-height;
    font-weight: 700;

    :deep(.vehicle-name) {
      grid-row: 2;
    }

    :deep(.vehicle) {
      transform: translateY(20px);
    }
  }

  .operator {
    flex: none;
    display: grid;
    place-items: center;
    height: $icon-height;
    color: var(--raccoon-operator);
    font-size: 34px;
    font-weight: 700;
  }

  .empty {
    align-self: center;
    color: var(--raccoon-operator);
    text-align: center;
    font-size: 17px;
    line-height: 1.15;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }
}
</style>
