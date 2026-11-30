<template>
  <RouterView />
  <hr class="footer">
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router'
import { setFeatureVisit } from '@/shared/uiKit/newFeatureBadge/newFeatureBadge'
import { useBackground } from '@/shared/uiKit/pageBackground/useBackground'
import OnslaughtBackground from './OnslaughtBackground.vue'

setFeatureVisit('onslaught')
useBackground(OnslaughtBackground)
</script>


<style lang="scss">
.comp7-tooltip {
  --popover-background-color: rgba(16, 29, 51, 1);
  --popover-border-color: rgb(40, 57, 85);
}
</style>

<style scoped lang="scss">
.footer {
  margin-top: 200px;
  margin-bottom: 50px;
  border: 1px solid rgba(255, 255, 255, 0.07);
}
</style>
