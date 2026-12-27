<template>
  <div class="footer-info">
    <p>
      <span>{{ t(`author:${mod.tag}`) }}</span>
      <a :href="mod.source.url" target="_blank" rel="noopener noreferrer" @click.stop>{{ mod.source.name }}</a>
      <span v-if="!canUpdate">v{{ mod.version }} ({{ mod.date }})</span>
      <span v-else class="update-badge">
        Можно обновить
        <span class="versions">
          {{ installedVersion }}
          <ArrowRight class="arrow-right" />
          {{ mod.version }}
        </span>
      </span>

      <span v-if="installed && !installResult && !canUpdate" class="already-installed">Установлен</span>
      <span v-if="mod.support" class="bold">{{ mod.support === 'mt-only' ? 'Только Lesta' : 'Только WG' }}</span>
    </p>

    <div class="actions">
      <Download class="download" @click.stop="emit('download', $event, mod.tag)" />
      <span v-if="installed && installResult" class="install-success">
        <Checkmark /> {{ installResult === 'updated' ? 'Обновлён' : 'Установлен' }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '@/shared/i18n/useI18n'
import Checkmark from '../assets/checkmark-bold.svg'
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
  installed: boolean
  installResult?: 'installed' | 'updated'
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
  flex-wrap: wrap;
  align-items: center;
  gap: 1em;

  p {
    flex: 1 1 6em;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 16px;
    overflow-wrap: anywhere;
    overflow: clip;

    // В начале каждой строки разделитель оказывается за границей контейнера.
    > * + * {
      position: relative;

      &::before {
        content: '';
        position: absolute;
        left: -8px;
        top: 50%;
        transform: translate(-50%, -50%);
        width: 3px;
        height: 3px;
        border-radius: 50%;
        background-color: var(--font-color);
      }
    }
  }

  @media (max-width: 550px) {
    flex-direction: column;
    justify-content: space-between;
    align-items: stretch;
    gap: 8px;

    p {
      flex: none;
    }
  }

  .actions {
    min-height: 34px;
    display: flex;
    align-items: center;
    margin-left: auto;
    gap: 10px;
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
    padding: 0.4em 0.5em;
    color: white;
    border-radius: 1em;
    font-size: 0.8em;
    font-weight: bold;
    line-height: 1.2;
    text-align: center;
    text-box-edge: cap alphabetic;
    text-box-trim: trim-both;
  }

  .update-badge {
    background-color: rgb(27, 114, 255);

    .versions {
      display: inline-block;
    }

    .arrow-right {
      width: 1em;
      height: 1em;
      fill: currentColor;
      vertical-align: -0.15em;
    }
  }

  .already-installed {
    background-color: rgb(18, 178, 69);
  }

  .install-success {
    display: flex;
    align-items: center;
    gap: 4px;
    color: #54df83;
    font-size: 0.9em;

    svg {
      width: 1.2em;
      height: 1.2em;
    }
  }
}
</style>
