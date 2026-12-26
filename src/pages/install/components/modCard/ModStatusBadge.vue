<template>
  <span v-if="installedVersion" class="status-badge" :class="{ update }">
    <template v-if="update">
      <span class="label">Обновление </span>{{ installedVersion }}
      <ArrowRight /> {{ latestVersion }}
    </template>
    <template v-else>Установлен</template>
  </span>
  <span v-else-if="support" class="status-badge support">
    {{ support === 'mt-only' ? 'Только Lesta' : 'Только WG' }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ArrowRight from '../../assets/arrow-right.svg'
import { dotSeparatedCompare } from '../../utils/installer'

const props = defineProps<{
  installedVersion?: string
  latestVersion?: string
  support?: 'mt-only' | 'wot-only'
}>()

const update = computed(() => {
  if (!props.installedVersion || !props.latestVersion) return false
  return dotSeparatedCompare(props.installedVersion, props.latestVersion) === -1
})
</script>

<style lang="scss" scoped>
.status-badge {
  background-color: rgb(18, 178, 69);
  color: #fff;
  padding: 0.35em 0.5em;
  font-size: 0.8em;
  line-height: 1.2;
  text-box-edge: cap alphabetic;
  text-box-trim: trim-both;
  border-radius: 50px;
  box-shadow: 0 0 15px rgba(0, 0, 0, 0.8);
  font-weight: bold;
  white-space: nowrap;

  &.update {
    background-color: rgb(27, 114, 255);
  }

  &.support {
    background-color: #347bce;
  }

  svg {
    height: 12px;
    fill: currentColor;
    display: inline-block;
    margin-bottom: -0.14em;
  }

  @container compact-status (max-width: 175px) {
    .label {
      display: none;
    }
  }

  @container compact-status (max-width: 100px) {
    font-size: 11px;
  }
}
</style>
