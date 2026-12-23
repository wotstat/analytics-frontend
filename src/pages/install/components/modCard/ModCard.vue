<template>
  <div class="mod card" ref="card" :class="{ 'simple': !showGlowEffect }"
    :style="{ ...targetStyleThrottled, ...elementMousePositionStyleThrottled }" @click="isChecked = !isChecked">

    <div class="content-container">
      <div class="image">
        <img :src="image" v-for="(image, i) in images" :class="`layer-${i}`" />
      </div>

      <div class="info">
        <slot name="info" v-if="slots.info"></slot>
        <template v-else>
          <div class="header">
            <h5>{{ title }}</h5>
            <Github class="github" />
          </div>
          <p>{{ description }}</p>
          <div class="badges">
            <div class="badge version">{{ version }}</div>
          </div>
        </template>
      </div>

      <div class="top-badges">
        <div class="badge blue"
          v-if="installedVersion && latestVersion && dotSeparatedCompare(installedVersion, latestVersion) == -1">
          Обновление {{ installedVersion }}
          <ArrowRight class="arrow-right" /> {{ latestVersion }}
        </div>
        <div class="badge green" v-else-if="installedVersion">Установлен</div>
        <button type="button" class="details" @click.stop="emit('details')">?</button>
      </div>
    </div>

    <div class="checkbox-container" :class="{ checked: isChecked }">
      <div class="line"></div>
      <button>
        <CheckMark class="checkmark" />
      </button>
    </div>
  </div>
</template>


<script setup lang="ts">
import { computed, useSlots, useTemplateRef } from 'vue'
import Github from '../../assets/github.svg'
import CheckMark from '../../assets/checkmark-bold.svg'
import ArrowRight from '../../assets/arrow-right.svg'
import { useMouseInElement } from '@vueuse/core'
import { useCardRotation } from './useCardRotation'
import { useNextAnimationFrameThrottle } from './useNextAnimationFrameThrottle'
import { show3dEffect, showGlowEffect } from '../cardIntaractionControl'
import { dotSeparatedCompare } from '../../utils/installer'

const card = useTemplateRef<HTMLElement>('card')
const emit = defineEmits<{ details: [] }>()

const isChecked = defineModel({
  type: Boolean,
  required: true,
})

const props = defineProps<{
  image: string | string[]
  latestVersion?: string
  installedVersion?: string
  title?: string
  description?: string
  version?: string
  preventEffects?: boolean
}>()

const slots = useSlots()

const images = computed(() => Array.isArray(props.image) ? props.image : [props.image])

const rot = useCardRotation(card, { enabled: () => show3dEffect.value && !props.preventEffects })
const { elementX, elementY, elementWidth, elementHeight } = useMouseInElement(card)

const targetStyle = computed(() => {
  const x = rot.x.value
  const y = rot.y.value

  const MULTIPLIER = 1
  return {
    '--x-rotation': `${-y * MULTIPLIER}deg`,
    '--y-rotation': `${x * MULTIPLIER}deg`,
    '--x-offset': `${x * 1.5}px`,
    '--y-offset': `${y * 1.5}px`,
    '--shadow-opacity': `${Math.min(0.2, Math.max(0.1, Math.max(Math.abs(x), Math.abs(y))))}`,
  }
})

const UPDATED_OFFSET = 100
const elementMousePositionStyle = computed<{ '--element-x': string, '--element-y': string, }>((prev) => {
  if (!showGlowEffect.value || props.preventEffects) return { '--element-x': '-10000px', '--element-y': '-10000px', }

  const distanceX = -Math.min(elementX.value, elementWidth.value - elementX.value)
  const distanceY = -Math.min(elementY.value, elementHeight.value - elementY.value)

  if (prev?.['--element-x'] == '0px' || prev?.['--element-y'] == '0px') prev = undefined

  if (distanceX > UPDATED_OFFSET || distanceY > UPDATED_OFFSET) {
    return prev || {
      '--element-x': `${UPDATED_OFFSET}px`,
      '--element-y': `${UPDATED_OFFSET}px`,
    }
  }

  return {
    '--element-x': `${elementX.value}px`,
    '--element-y': `${elementY.value}px`,
  }
})

// to prevent multiple layout recalculation
const targetStyleThrottled = useNextAnimationFrameThrottle(targetStyle)
const elementMousePositionStyleThrottled = useNextAnimationFrameThrottle(elementMousePositionStyle)
</script>


<style lang="scss" scoped>
@property --install-mod-fill-radius {
  syntax: '<percentage>';
  inherits: false;
  initial-value: 0%;
}

$content-border: 2px;
$image-border-radius: calc(15px - $content-border);
$selection-transition: 300ms ease-out;
$fill-transition: --install-mod-fill-radius $selection-transition;
$button-transition: filter 0.2s ease-out, border-color 0.2s ease-out;

.mod {
  --install-card-outline: inset 0 0 0 #{$content-border} var(--install-card-outline-color);
  --install-mod-fill-radius: 0%;

  flex: 1;
  padding: 0;
  position: relative;
  z-index: 5;
  cursor: pointer;
  user-select: none;
  container: mod-container / inline-size;

  background:
    var(--install-card-surface),
    radial-gradient(circle farthest-corner at 50% 100%,
      rgb(101 153 117 / 7%) var(--install-mod-fill-radius),
      rgb(101 153 117 / 13%) calc(var(--install-mod-fill-radius) * 1.12),
      transparent calc(var(--install-mod-fill-radius) * 1.35));
  transition: $fill-transition;
  transform: perspective(400px) rotateX(var(--x-rotation)) rotateY(var(--y-rotation));
  box-shadow: var(--install-card-outline),
    calc(var(--x-offset) * -2) calc(var(--y-offset) * -2) 10px 0 rgb(0 0 0 / var(--shadow-opacity));

  &:has(.checkbox-container.checked) {
    --install-mod-fill-radius: 100%;
  }

  &.simple {
    transition: $fill-transition, box-shadow 0.2s ease-out, background-color 0.2s ease-out;

    &:hover {
      background-color: rgb(157 187 170 / 8%);
      box-shadow: var(--install-card-outline), 0 0 10px #0004;
    }
  }

  .content-container {
    display: flex;
    flex-direction: column;
    padding-bottom: 10px;

    .image {
      background-color: rgba(0, 0, 0, 0.08);

      img {
        @for $i from 0 through 4 {
          &.layer-#{$i} {
            transform: translate(calc(var(--x-offset) / ($i + 1)), calc(var(--y-offset) / ($i + 1)));
            z-index: calc(5 - $i);
          }
        }
      }
    }

    .image {
      height: 200px;
      border-top-left-radius: $image-border-radius;
      border-top-right-radius: $image-border-radius;
      overflow: hidden;
      margin: $content-border;
      position: relative;

      img {
        display: block;
        width: 100%;
        height: 100%;
        scale: 1.04;
        object-fit: cover;
        user-select: none;
        pointer-events: none;
        position: absolute;
      }
    }

    .info {
      padding: 1em;

      .header {
        display: flex;
        align-items: center;

        h5 {
          margin: 0;
          font-size: 1em;
          flex: 1;
        }

        .github {
          display: block;
          width: 20px;
          height: 20px;
        }
      }
    }
  }

  .top-badges {
    position: absolute;
    top: 5px;
    left: 5px;
    right: 0;
    display: flex;
    align-items: flex-start;
    z-index: 10;
    flex-wrap: wrap;
    gap: 5px;

    .details {
      flex: none;
      margin: 3px 8px 0 auto;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background-color: rgb(255 255 255 / 15%);
      backdrop-filter: blur(8px);
      color: white;
      text-shadow: 0 1px 3px rgb(0 0 0 / 45%);
      font-size: 17px;
      font-weight: bold;
      line-height: 1;
      transition: opacity 0.15s ease-out, background-color 0.15s ease-out;

      &:hover {
        background-color: rgb(255 255 255 / 25%);
      }
    }

    .badge {
      background-color: rgb(27, 114, 255);
      color: #fff;
      padding: 0.35em 0.5em;
      font-size: 0.8em;
      line-height: 1.2;
      text-box-edge: cap alphabetic;
      text-box-trim: trim-both;
      border-radius: 50px;
      margin-right: 0.5em;
      box-shadow: 0 0 15px rgba(0, 0, 0, 0.8);
      font-weight: bold;
      white-space: nowrap;

      svg {
        height: 12px;
        fill: currentColor;
        display: inline-block;
        margin-bottom: -0.14em;
      }

      &.blue {
        background-color: rgb(27, 114, 255);
      }

      &.green {
        background-color: rgb(18, 178, 69);
      }
    }
  }

  @media (hover: hover) and (pointer: fine) {
    &:not(:hover) .details {
      opacity: 0;
      pointer-events: none;
    }
  }

  .checkbox-container {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;

    .line {
      position: absolute;
      left: 50%;
      bottom: 0;
      transform: translate(-50%, 0);
      border-radius: 1px;

      width: 0%;
      transition: width $selection-transition;
      background-color: rgb(31, 229, 93);
      height: 2px;
    }

    button {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      background: #1c2522;

      border: 1.5px solid rgb(31, 229, 93);
      width: 30px;
      height: 30px;
      padding: 0;
      border-radius: 50%;

      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 0 0 rgb(31 229 93 / 45%);
      transition: $button-transition;

      &:hover {
        background-color: #25312b;
        filter: drop-shadow(0 0 10px rgba(24, 254, 97, 0.05));
        border-color: rgb(24, 254, 97);
      }

      .checkmark {
        width: 20px;
        height: 20px;
        display: block;
        color: white;
        transform: translateX(-2%) scale(0.65);
        stroke-dasharray: 1;
        stroke-dashoffset: 1;
        opacity: 0;
        transition: stroke-dashoffset 70ms ease-in, transform 70ms ease-in, opacity 60ms ease-in;
      }
    }

    &.checked {
      button {
        box-shadow: 0 0 6px 10px rgb(31 229 93 / 0%);
        transition: $button-transition, box-shadow 380ms ease-out;
      }

      .checkmark {
        stroke-dashoffset: 0;
        transform: translateX(-2%) scale(1);
        opacity: 1;
        transition:
          stroke-dashoffset 220ms cubic-bezier(0.36, 0, 0.24, 1),
          transform 360ms cubic-bezier(0.3, 1.9, 0.5, 1),
          opacity 60ms ease-out;
      }

      .line {
        width: 70%;
      }
    }
  }

  &:not(.simple)::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    padding: $content-border;
    pointer-events: none;
    background: radial-gradient(circle 82px at var(--element-x) var(--element-y), rgb(207 227 215 / 32%), transparent);
    mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    mask-composite: exclude;
  }


  @container mod-container (min-width: 450px) {
    .top-badges {
      right: 60%;
    }

    .content-container {
      flex-direction: row;
      padding-bottom: 0px;

      .image {
        border-top-right-radius: 0px;
        border-bottom-left-radius: $image-border-radius;

        min-width: 40%;
        max-width: 40%;


        img {
          transform: translate(calc(var(--x-offset) / 0.4), var(--y-offset));
        }
      }
    }
  }

}
</style>
