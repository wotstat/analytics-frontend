<template>
  <div class="footer-info">
    <p>
      <span>{{ t(`author:${mod.tag}`) }}</span>
      <span> • </span>
      <a :href="mod.source.url" target="_blank" rel="noopener noreferrer" @click.stop>{{ mod.source.name }}</a>
      <span> • </span>
      <span v-if="!canUpdate">v{{ mod.version }} ({{ mod.date }})</span>
      <span v-else class="update-badge">
        Можно обновить
        {{ installedVersion }}
        <ArrowRight class="arrow-right" />
        {{ mod.version }}
      </span>

      <template v-if="!canUpdate && installedVersion">
        <span> • </span>
        <span class="already-installed">Установлен</span>
      </template>

      <template v-if="mod.support">
        <span> • </span>
        <span class="bold">{{ mod.support === 'mt-only' ? 'Только Lesta' : 'Только WG' }}</span>
      </template>
    </p>

    <Download class="download" @click.stop="emit('download', $event, mod.tag)" />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '@/shared/i18n/useI18n'
import ArrowRight from '../assets/arrow-right.svg'
import Download from '../assets/download.svg?component'
import i18n from '../mods/i18n.json'
import type { ModInfo } from '../mods/mods'

defineProps<{
  mod: Pick<ModInfo, 'tag' | 'source'> & {
    version: string
    date: string
    support: 'mt-only' | 'wot-only' | undefined
  }
  installedVersion?: string
  canUpdate: boolean
}>()

const emit = defineEmits<{
  download: [event: MouseEvent, tag: string]
}>()

const { t } = useI18n(i18n)
</script>

<style lang="scss" scoped>
.footer-info {
  display: flex;
  align-items: center;
  gap: 1em;

  p {
    flex: 1;
  }

  .download {
    flex: none;
    width: 20px;
    height: 20px;
    fill: currentColor;
    cursor: pointer;
    transition: filter 0.2s ease-out;
    padding: 5px;
    margin: -5px 0;

    &:hover {
      background-color: rgba(255, 255, 255, 0.1);
      border-radius: 5px;
    }
  }

  .update-badge,
  .already-installed {
    padding: 0.2em 0.5em;
    color: white;
    border-radius: 5px;
    font-size: 0.8em;
    font-weight: bold;
    line-height: 1.2;
    display: inline-flex;
    align-items: center;
  }

  .update-badge {
    background-color: #4a90e2;

    .arrow-right {
      width: 12px;
      height: 12px;
      fill: currentColor;
      display: block;
      margin: 0 0.2em;
      margin-bottom: -1.5px;
    }
  }

  .already-installed {
    background-color: #2cb030;
  }
}
</style>
