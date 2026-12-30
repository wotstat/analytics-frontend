<template>
  <AchievementCompareMetaCard v-if="tankTag" :context :kind :heading :tank-tag />
  <AchievementTableMetaCard v-else :context :kind :heading />
</template>

<script setup lang="ts">
import type { RenderContext } from '@/meta/utils'
import type { AchievementKind } from '../utils/achievements'
import AchievementTableMetaCard from './AchievementTableMetaCard.vue'
import AchievementCompareMetaCard from './compare/AchievementCompareMetaCard.vue'

defineProps<{
  context: RenderContext
  kind: AchievementKind
  heading: string
  tankTag: string | null
}>()
</script>
