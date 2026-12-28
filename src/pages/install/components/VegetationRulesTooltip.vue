<template>
  <button ref="trigger" v-tooltip-target class="rules-trigger" type="button" @click.stop>
    <ShieldCheck class="shield" />
  </button>

  <DefineTooltip
    :placement="['top-float', 'bottom-float']"
    :viewport-offset="popoverViewportOffset"
    :arrow-size="7"
    :offset>
    <div class="vegetation-rules nice-scrollbar" :style="{ maxHeight }">
      <div class="answer">
        <div class="heading">
          <strong>За этот мод банят?</strong>
          <span v-if="gameVersions">{{ gameVersions }}</span>
        </div>
        <p>Нет, он полностью разрешён.</p>
      </div>
      <div class="answer">
        <strong>Где видны коллизии?</strong>
        <p>В оффлайн просмотре карт, реплеях и тренировках.</p>
      </div>
      <div class="answer">
        <strong>А если мод запретят?</strong>
        <p>В правилах появится отдельный пункт. Пока разработчики следят, как игроки пользуются модом.</p>
      </div>
      <div class="rules-links">
        <a
          href="https://tanki.su/ru/content/guide/ban/nonusefulmods/"
          target="_blank"
          rel="noopener noreferrer">
          Правила Лесты
          <OpenExternal />
        </a>
        <a
          href="https://worldoftanks.eu/ru/content/guide/fair-play/prohibited-mods/"
          target="_blank"
          rel="noopener noreferrer">
          Правила Wargaming
          <OpenExternal />
        </a>
      </div>
    </div>
  </DefineTooltip>
</template>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useElementBounding, useWindowSize } from '@vueuse/core'
import { popoverViewportOffset } from '@/pages/shared/header/useAdditionalHeaderHeight'
import { latestGameVersion } from '@/shared/game/domain/gameVersion'
import type { GameVendor } from '@/shared/game/domain/wot'
import { defineTooltip } from '@/shared/uiKit/tooltip/tooltip'
import ShieldCheck from '../assets/shield-check.svg?component'
import OpenExternal from '../assets/open-external.svg?component'

const props = defineProps<{ vendor: GameVendor | 'unknown' }>()

const gameVersions = computed(() => {
  const versions = latestGameVersion.value
  if (!versions) return ''
  if (props.vendor === 'wot') return versions.wargaming.modsFolder
  if (props.vendor === 'mt') return versions.lesta.modsFolder
  return `${versions.lesta.modsFolder}, ${versions.wargaming.modsFolder}`
})

const { DefineTooltip, vTooltipTarget } = defineTooltip({ interactive: true })
const offset = 8
const trigger = useTemplateRef('trigger')
const bounds = useElementBounding(trigger)
const { height } = useWindowSize()
const maxHeight = computed(() => {
  const { top, bottom } = popoverViewportOffset.value
  const space = Math.max(bounds.top.value - top, height.value - bottom - bounds.bottom.value)
  return `${Math.floor(space) - offset - 2}px`
})
</script>

<style lang="scss" scoped>
.rules-trigger {
  flex: none;
  padding: 5px 3px;
  margin: -5px -3px -5px -8px;
  cursor: help;

  .shield {
    display: block;
    width: 20px;
    height: 20px;
    translate: 0 1px;
    color: #34ff59;
  }

  &:hover {
    filter: brightness(1.2);
  }
}

.vegetation-rules {
  box-sizing: border-box;
  width: min(410px, 100vw - 24px);
  overflow: auto;
  padding: 14px;
  display: grid;
  gap: 10px;
  color: #d8d8d8;
  font-size: 14px;
  line-height: 1.35;

  .answer {
    display: grid;
    gap: 3px;

    strong {
      color: #fafafa;
    }

    p {
      text-wrap: pretty;
    }
  }

  .heading {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 7px;

    span {
      margin-left: auto;
      color: #aaa;
      font-size: 13px;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }

    @media (max-width: 420px) {
      gap: 3px 6px;

      span {
        font-size: 12px;
      }
    }
  }

  .rules-links {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    border-top: 1px solid rgb(255 255 255 / 12%);
    padding-top: 10px;
    font-size: 13px;

    a {
      display: flex;
      align-items: center;
      gap: 5px;
      color: #70b6ff;

      &:hover {
        text-decoration: underline;
      }

      svg {
        width: 11px;
        height: 11px;
        fill: currentColor;
      }
    }
  }
}
</style>
