<template>
  <div class="ingredients">
    <template v-for="(part, index) in items" :key="index">
      <IngredientPlus v-if="index" class="plus" />
      <div class="ingredient" :class="{ highlight: highlightLast && index === 2 }">
        <GameResource
          :kind="part.resource[0]"
          :tag="part.tag"
          :variant="part.resource[5]"
          :amount="part.amount"
          :quantity-label="showSingle ? part.quantity : undefined"
          center-picture
          show-name-tooltip />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import GameResource from '../../resources/GameResource.vue'
import IngredientPlus from '../../utils/ingredient-plus.svg'
import type { Part } from './catalog'

defineProps<{ items: Part[], highlightLast?: boolean, showSingle?: boolean }>()
</script>

<style scoped lang="scss">
.ingredients {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr;
  gap: 4px;
  margin-block: 12px;
}

.plus {
  width: 16px;
  height: 16px;
  align-self: center;
  color: var(--raccoon-operator);
}

.ingredient {
  display: grid;
  grid-template-rows: 68px;
  padding: 5px 2px;
  min-width: 0;
  color: var(--raccoon-text-secondary);

  &.highlight {
    place-self: center;
    box-sizing: border-box;
    width: min(100%, 78px);
    aspect-ratio: 1;
    grid-template-rows: minmax(0, 1fr);
    background: #d78c4321;
    box-shadow: inset 0 0 0 1px #eaab6359;
    border-radius: 9px;
    color: #ffce8b;
  }

  .resource {
    max-width: 96px;
    margin-inline: auto;
  }

  :deep(.quantity) {
    font-size: 14px;
  }
}
</style>
