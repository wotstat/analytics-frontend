<template>
  <div class="mascot">
    <div ref="figure" class="figure">
      <div v-if="hearts.length" class="hearts">
        <img v-for="heart in hearts"
          :key="heart.id"
          :src="heart.image"
          :style="heart.style"
          class="heart"
          alt=""
          draggable="false"
          @animationend="removeHeart(heart.id)">
      </div>
      <button type="button" class="hit-area" @click="react">
        <span ref="artwork" class="artwork">
          <img src="./raid.webp" class="art" alt="Матрас" draggable="false">
          <Transition name="counter">
            <MascotClickCounter v-if="clickCount > 20" :count="Math.min(clickCount, 999_999)" class="counter" />
          </Transition>
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLocalStorage } from '@vueuse/core'
import { onBeforeUnmount, onDeactivated, shallowRef, useTemplateRef } from 'vue'
import MascotClickCounter from './counter/MascotClickCounter.vue'
import GrowingHeart from './hearts/growing.png'
import PinkHeart from './hearts/pink.png'
import RedHeart from './hearts/red.png'
import SparklingHeart from './hearts/sparkling.png'

type Heart = {
  id: number
  image: string
  style: Record<string, string>
}

const heartImages = [RedHeart, PinkHeart, SparklingHeart, GrowingHeart]
const maxHearts = 256
const minHeartsPerClick = 3
const maxHeartsPerClick = 13
const figure = useTemplateRef<HTMLElement>('figure')
const artwork = useTemplateRef<HTMLSpanElement>('artwork')
const hearts = shallowRef<Heart[]>([])
const clickCount = useLocalStorage('raccoon-recipes:mascot-clicks', 0)

let lastClickAt = -Infinity
let nextHeartId = 0
let pendingHearts = 0
let tilt = 1
let wobble: Animation | undefined

function playWobble(art: HTMLSpanElement) {
  const isWobbling = wobble?.playState === 'running'
  const initial = isWobbling ? getComputedStyle(art).transform : 'none'
  wobble?.cancel()
  tilt = -tilt

  wobble = art.animate([
    { transform: initial },
    { transform: `rotate(${tilt * 7}deg) scale(0.94)`, offset: 0.19 },
    { transform: `rotate(${-tilt * 5}deg) scale(0.97)`, offset: 0.46 },
    { transform: `rotate(${tilt * 3}deg) scale(0.99)`, offset: 0.73 },
    { transform: 'none' },
  ], { duration: 600, easing: 'ease-out' })
}

function react() {
  const art = artwork.value
  if (!art || !figure.value) return

  clickCount.value += 1
  const now = performance.now()
  const interval = now - lastClickAt
  const intensity = Math.max(0, 1 - interval / 450)
  const count = minHeartsPerClick + Math.floor((maxHeartsPerClick - minHeartsPerClick) * intensity)
  lastClickAt = now

  pendingHearts = Math.min(pendingHearts + count, maxHeartsPerClick)
  spawnPendingHearts()
  playWobble(art)
}

function spawnPendingHearts() {
  const frame = figure.value
  const count = Math.min(pendingHearts, maxHearts - hearts.value.length)
  if (!frame || count === 0) return

  pendingHearts -= count
  const { clientWidth: width, clientHeight: height } = frame
  const bounds = frame.getBoundingClientRect()
  const scale = bounds.width / width
  const viewportLeft = -bounds.left / scale
  const viewportRight = (document.documentElement.clientWidth - bounds.left) / scale

  const burst = Array.from({ length: count }, (_, index): Heart => {
    const id = nextHeartId++
    const angle = Math.PI * (0.08 + 0.84 * (index + Math.random()) / count)
    const distance = 75 + Math.random() * 105
    const startX = width * (0.42 + Math.random() * 0.13)
    const startY = height * (0.18 + Math.random() * 0.17)
    const size = 14 + Math.random() * 16

    const margin = size * Math.SQRT1_2 + 6
    const travelX = Math.min(
      viewportRight - margin - startX,
      Math.max(viewportLeft + margin - startX, Math.cos(angle) * distance * 1.4),
    )
    const travelY = -(18 + Math.sin(angle) * distance * 0.68)

    return {
      id,
      image: heartImages[id % heartImages.length],
      style: {
        left: `${startX}px`,
        top: `${startY}px`,
        '--heart-size': `${size}px`,
        '--heart-x': `${travelX}px`,
        '--heart-y': `${travelY}px`,
        '--heart-rotation': `${(Math.random() - 0.5) * 70}deg`,
        '--heart-duration': `${1600 + Math.random() * 650}ms`,
      },
    }
  })

  hearts.value = [...hearts.value, ...burst]
}

function removeHeart(id: number) {
  hearts.value = hearts.value.filter(heart => heart.id !== id)
  spawnPendingHearts()
}

function clearReaction() {
  wobble?.cancel()
  wobble = undefined
  hearts.value = []
  pendingHearts = 0
  lastClickAt = -Infinity
}

onDeactivated(clearReaction)
onBeforeUnmount(clearReaction)
</script>

<style scoped lang="scss">
.mascot {
  --figure-ratio: calc(924 / 980);

  display: grid;
  place-items: center;
  pointer-events: none;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;

  .figure {
    position: relative;
    width: 100%;
    aspect-ratio: var(--figure-ratio);
  }

  @container raccoon (height > 0px) {
    .figure {
      width: min(100%, calc(100cqh * var(--figure-ratio)));
    }
  }

  .hit-area {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      clip-path: polygon(29% 0, 60% 0, 65% 25%, 74% 36%, 90% 34%, 92% 49%, 73% 59%, 23% 64%, 21% 44%, 29% 25%);
      cursor: url('./hearts/cursor.png') 16 15, pointer;
      pointer-events: auto;
    }
  }

  .artwork {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    transform-origin: center 78%;
    pointer-events: none;
  }

  .art {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .counter {
    position: absolute;
    bottom: 10%;
    left: 50%;
    width: 86%;
    transform: translate3d(-50%, 0%, 0);

    @container raccoon (height > 0px) {
      width: 42%;
    }
  }

  .counter-enter-active {
    transition: opacity 240ms ease-out, transform 360ms cubic-bezier(0.18, 0.75, 0.32, 1.3);
  }

  .counter-enter-from {
    opacity: 0;
    transform: translate3d(-50%, 40%, 0) scale(0.8);
  }

  .hearts {
    position: absolute;
    inset: 0;
    pointer-events: none;

    .heart {
      position: absolute;
      width: var(--heart-size);
      height: var(--heart-size);
      filter: drop-shadow(0 1px 5px #36150a88);
      animation: heart-flight var(--heart-duration) cubic-bezier(0.25, 0.3, 0.48, 1) both;
    }
  }
}

@keyframes heart-flight {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) rotate(0deg) scale(0.4);
  }

  20%,
  60% {
    opacity: 1;
  }

  100% {
    opacity: 0;
    transform: translate(calc(-50% + var(--heart-x)), calc(-50% + var(--heart-y))) rotate(var(--heart-rotation));
  }
}
</style>
