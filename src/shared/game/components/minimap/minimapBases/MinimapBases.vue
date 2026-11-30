<template>
  <div
    class="overlay"
    :class="{ 'highlight-team': hasHighlightedMarkers, 'highlight-ally': highlightTeam === team }"
    :arenaTag="tag">
    <template v-if="showPoi">
      <img v-for="point in meta?.poi"
        class="poi-point"
        :style="pos(point.position)"
        :src="images[`Poi_${point.type}`]"
        :t="point.type">
    </template>

    <img v-for="(spawn, i) in allyTeamSpawnPoints"
      class="spawn-point"
      :class="{ highlighted: highlightTeam === team }"
      :style="pos(spawn)"
      :src="images[`AllyTeamSpawnEntry_green_${i + 1}`]">
    <img v-for="(spawn, i) in enemyTeamSpawnPoints"
      class="spawn-point"
      :class="{ highlighted: highlightTeam === spawn.team }"
      :style="pos(spawn.position)"
      :src="images[`EnemyTeamSpawnEntry_red_${i + 1}`]">

    <img v-for="(base, i) in allyBases"
      class="team-base"
      :class="{ highlighted: highlightTeam === team }"
      :style="pos(base)"
      :src="images[`AllyTeamBaseEntry_green_${allyBases.length > 1 ? i + 1 : i}`]">
    <img v-for="(base, i) in enemyBases"
      class="team-base"
      :class="{ highlighted: highlightTeam === base.team }"
      :style="pos(base.position)"
      :src="images[`EnemyTeamBaseEntry_red_${enemyBases.length > 1 ? i + 1 : i}`]">

    <img v-for="(point, i) in meta?.control"
      class="control"
      :style="pos(point)"
      :src="images[`ControlPointEntry_${i}`]">
  </div>
</template>


<script setup lang="ts">
import { computed } from 'vue'
import { getArenaMeta, relativeMapPosition } from '@/shared/game/domain/arenas/arenas'
import { GameVendor } from '@/shared/game/domain/wot'

const props = withDefaults(defineProps<{
  tag: string
  game?: GameVendor
  gameplay?: string
  team?: number
  showPoi?: boolean
  highlightTeam?: number
}>(), {
  game: 'mt',
  gameplay: 'ctf',
  team: 1,
  showPoi: true
})

const meta = computed(() => getArenaMeta(props.game, props.tag, props.gameplay))
const hasHighlightedMarkers = computed(() => {
  const arena = meta.value
  const { highlightTeam, team } = props
  if (!arena || !team || highlightTeam === undefined) return false
  return [...arena.spawn, ...arena.bases].some(group => group.team === highlightTeam && group.positions.length > 0)
})

const images = Object.fromEntries(
  Object.entries(import.meta.glob<{ default: string }>('./assets/*', { eager: true }))
    .map(([key, value]) => [key.replace('./assets/', '').replace('.png', ''), value.default])
)

const allyBases = computed(() => {
  if (!meta.value || !props.team) return []
  return meta.value.bases.filter(base => base.team == props.team).flatMap(base => base.positions)
})

const enemyBases = computed(() => {
  if (!meta.value || !props.team) return []
  return meta.value.bases
    .filter(base => base.team != props.team)
    .flatMap(({ team, positions }) => positions.map(position => ({ position, team })))
})

const allyTeamSpawnPoints = computed(() => {
  if (!meta.value || !props.team) return []
  return meta.value.spawn.filter(spawn => spawn.team == props.team).flatMap(spawn => spawn.positions)
})

const enemyTeamSpawnPoints = computed(() => {
  if (!meta.value || !props.team) return []
  return meta.value.spawn
    .filter(spawn => spawn.team != props.team)
    .flatMap(({ team, positions }) => positions.map(position => ({ position, team })))
})

function pos(position: { x: number, y: number }) {
  if (!meta.value) return { left: '0px', top: '0px' }
  const { x, y } = relativeMapPosition(position, meta.value!)
  return { left: `${x * 100}%`, top: `${y * 100}%` }
}

</script>


<style lang="scss" scoped>
.overlay {
  aspect-ratio: 1 / 1;
  pointer-events: none;
  user-select: none;
  overflow: hidden;

  .team-base,
  .spawn-point,
  .control,
  .poi-point {
    position: absolute;
    transform: translate(-50%, -50%) scale(var(--minimap-scale, 1));
    width: 20%;
  }

  .poi-point {
    width: 13%;
  }

  &.highlight-team {
    --glow-color: #ff3429b5;

    &.highlight-ally {
      --glow-color: #8fee42b5;
    }

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, 0.45);
    }

    .highlighted {
      z-index: 1;
      filter: drop-shadow(0 0 20px var(--glow-color));
    }
  }
}
</style>
