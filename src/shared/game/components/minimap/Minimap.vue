<template>
  <div class="minimap">
    <MinimapBackground class="background" :tag :size :gameplay :game :loading />
    <MinimapBases v-if="showBases"
      :tag
      :gameplay
      :game
      :team
      :show-poi
      :highlight-team />
    <div class="overlay" ref="overlay" v-if="slots.default">
      <slot v-bind="{ width, height }" />
    </div>
  </div>
</template>


<script setup lang="ts">
import { useSlots, useTemplateRef } from 'vue'
import { GameVendor } from '@/shared/game/domain/wot'
import MinimapBackground from './minimapBackground/MinimapBackground.vue'
import MinimapBases from './minimapBases/MinimapBases.vue'
import { useElementSize } from '@vueuse/core'

withDefaults(defineProps<{
  game?: GameVendor
  gameplay?: string
  size?: 'small' | 'medium'
  tag: string
  team?: number
  showBases?: boolean
  showPoi?: boolean
  highlightTeam?: number
  loading?: 'lazy' | 'eager'
}>(), {
  game: 'mt',
  gameplay: 'ctf',
  team: 1,
  showBases: true,
  showPoi: true
})

const overlay = useTemplateRef('overlay')
const { width, height } = useElementSize(overlay)

const slots = useSlots()

</script>


<style lang="scss" scoped>
.minimap {
  position: relative;
  width: 100%;
  height: 100%;

  .background {
    width: 100%;
  }

  .overlay {
    position: absolute;
    inset: 0;
  }
}
</style>
