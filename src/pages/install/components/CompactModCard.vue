<template>
  <div class="compact-mod">
    <img
      :class="preview?.type ?? 'screenshot'"
      :src="preview?.src ?? modPreviews[mod.tag][0]"
      draggable="false"
      alt="">
    <slot />
    <div class="info">
      <div class="heading">
        <button v-if="hasDetails" type="button" @click.stop="emit('details')">{{ t(`name:${mod.tag}`) }}</button>
        <span v-else>{{ t(`name:${mod.tag}`) }}</span>
        <slot name="heading" />
        <div v-if="installedVersion || mod.support" class="status">
          <ModStatusBadge :installed-version :latest-version="mod.version" :support="mod.support" />
        </div>
      </div>
      <p>{{ t(`short:${mod.tag}`) }}</p>
      <div class="actions">
        <button v-if="hasDetails" type="button" @click.stop="emit('details')">Подробнее</button>
        <span>v{{ mod.version }}</span>
        <Download class="download" @click.stop="emit('download', $event, mod.tag)" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ModStatusBadge from './modCard/ModStatusBadge.vue'
import { useI18n } from '@/shared/i18n/useI18n'
import Download from '../assets/download.svg?component'
import i18n from '../mods/i18n.json'
import { compactModPreviews, modPreviews } from '../mods/previews'

const props = defineProps<{
  mod: {
    tag: string
    version: string
    support?: 'mt-only' | 'wot-only'
  }
  installedVersion?: string
  hasDetails: boolean
}>()

const emit = defineEmits<{
  details: []
  download: [event: MouseEvent, tag: string]
}>()

const { t } = useI18n(i18n)
const preview = computed(() => compactModPreviews[props.mod.tag])
</script>

<style lang="scss" scoped>
@use './modCard/selection' as *;

.compact-mod {
  --preview-width: 40%;
  --install-card-surface: linear-gradient(125deg, rgb(255 255 255 / 5%), rgb(255 255 255 / 2.5%));
  --install-card-outline-color: rgb(255 255 255 / 9%);
  --install-mod-fill-radius: 0%;

  @include selection-fill(26px 26px);
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px var(--preview-width) 16px 16px;
  border-radius: 12px;
  outline: 1px solid var(--install-card-outline-color);
  outline-offset: -1px;
  cursor: pointer;
  user-select: none;

  @supports (corner-shape: squircle) {
    corner-shape: squircle;
    border-radius: 22px;
  }

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    transition: background-color 0.15s ease;
  }

  &:hover::before {
    background-color: rgb(255 255 255 / 2.5%);
  }

  &:has(.is-checked) {
    --install-mod-fill-radius: 100%;
  }

  img {
    position: absolute;
    z-index: -1;
    inset: 0 0 0 auto;
    height: 100%;

    &.illustration {
      right: 6px;
      width: var(--preview-width);
      object-fit: contain;
      object-position: right;
      filter: drop-shadow(0 4px 5px #0005);
    }

    &.screenshot,
    &.landscape,
    &.icon {
      max-width: calc(var(--preview-width) + 8%);
      object-fit: cover;
      mask-image: linear-gradient(to right, transparent, #0002 22%, #0008 43%, #000e 65%, black 85%);
    }

    &.screenshot,
    &.icon {
      width: 100%;
    }

    &.landscape {
      aspect-ratio: 2.6;
      object-position: 68% top;
    }
  }

  .status {
    position: absolute;
    top: 4px;
    right: 4px;
    width: calc(var(--preview-width) - 16px);
    display: flex;
    justify-content: flex-end;
    container: compact-status / inline-size;
    font-size: 15px;

    .status-badge {
      border-radius: 8px;
    }
  }

  .info {
    display: flex;
    flex-direction: column;
    align-self: stretch;
    gap: 5px;
  }

  .heading,
  .actions {
    display: flex;
    align-items: center;
    gap: 5px 10px;
  }

  .heading {
    font-weight: bold;
    line-height: 1.2;
  }

  button {
    font: inherit;
    text-align: left;

    &:hover {
      text-decoration: underline;
    }
  }

  p {
    color: #b8b8b8;
    font-size: 14px;
    line-height: 1.3;
  }

  .actions {
    flex-wrap: wrap;
    margin-top: auto;
    padding-top: 5px;
    font-size: 13px;
    color: #aaa;

    button {
      color: #59aaff;
    }

    .download {
      width: 17px;
      height: 17px;
      fill: currentColor;
      padding: 5px;
      margin: -5px;
      border-radius: 5px;

      &:hover {
        color: white;
        background-color: rgb(255 255 255 / 10%);
      }
    }
  }

  @media screen and (max-width: 500px) {
    --preview-width: 32%;

    padding-block: 14px;
    padding-left: 12px;
    gap: 9px;

    &:has(.illustration, .icon) {
      --preview-width: clamp(32%, 100% - 196px, 38%);
    }
  }
}
</style>
