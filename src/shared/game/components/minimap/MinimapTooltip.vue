<template>
  <div v-tooltip-target:minimap.instant>
    <slot v-bind="{ showBases }">
      <MinimapBackground :tag :game :gameplay class="thumbnail" />
    </slot>

    <DefineTooltip
      :placement="['top-float', 'right-float', 'bottom-float']"
      :arrow-size="7"
      :viewport-offset="popoverViewportOffset">
      <div class="minimap-preview">
        <Minimap :tag :game :team :gameplay :show-bases />
      </div>
    </DefineTooltip>
  </div>
</template>


<script setup lang="ts">
import { popoverViewportOffset } from '@/pages/shared/header/useAdditionalHeaderHeight'
import { getArenaMeta } from '@/shared/game/domain/arenas/arenas'
import type { GameVendor } from '@/shared/game/domain/wot'
import { defineTooltip } from '@/shared/uiKit/tooltip/tooltip'
import { computed } from 'vue'
import Minimap from './Minimap.vue'
import MinimapBackground from './minimapBackground/MinimapBackground.vue'

const props = withDefaults(defineProps<{
  tag: string
  gameplay: string
  team?: number
  game?: GameVendor
  twoTeamMarkersOnly?: boolean
}>(), {
  game: 'mt',
  team: 1,
})

const { DefineTooltip, vTooltipTarget } = defineTooltip()
const showBases = computed(() => {
  if (!props.twoTeamMarkersOnly) return true
  const meta = getArenaMeta(props.game, props.tag, props.gameplay)
  if (!meta) return false
  const teams = new Set([...meta.spawn, ...meta.bases].map(({ team }) => team).filter(team => team > 0))
  return teams.size === 2 && teams.has(1) && teams.has(2)
})
</script>


<style lang="scss" scoped>
.thumbnail {
  width: 100%;
}

.minimap-preview {
  width: min(250px, calc(100vw - 32px));
}
</style>
