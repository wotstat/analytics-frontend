<template>
  <button class="shuffle" type="button" @click="rollDice">
    <span ref="dice" class="dice">
      <svg viewBox="0 0 24 24" fill="currentColor">
        <g transform="rotate(-15 12 12)">
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="4"
            fill="none"
            stroke="currentColor"
            stroke-width="2" />
          <circle v-if="face % 2" cx="12" cy="12" r="1.5" />
          <template v-if="face >= 2">
            <circle cx="8" cy="8" r="1.5" />
            <circle cx="16" cy="16" r="1.5" />
          </template>
          <template v-if="face >= 4">
            <circle cx="16" cy="8" r="1.5" />
            <circle cx="8" cy="16" r="1.5" />
          </template>
          <template v-if="face === 6">
            <circle cx="8" cy="12" r="1.5" />
            <circle cx="16" cy="12" r="1.5" />
          </template>
        </g>
      </svg>
    </span>
    <span class="label">Случайно перемешать</span>
  </button>
</template>

<script setup lang="ts">
import { onDeactivated, ref, useTemplateRef } from 'vue'

const face = ref(5)
const dice = useTemplateRef<HTMLSpanElement>('dice')
let roll: Animation | undefined

function rollDice() {
  const icon = dice.value
  if (!icon) return

  const style = getComputedStyle(icon)
  const angle = parseFloat(style.rotate) || 0
  const lift = style.translate
  roll?.cancel()

  // Все грани симметричны при повороте на 180°. Сохраняем скорость при повторных кликах.
  const landing = Math.round(angle / 180) * 180 + 360
  const turn = landing - angle
  roll = icon.animate([
    { offset: 0, rotate: `${angle}deg` },
    { offset: 0, translate: lift, easing: 'ease-out' },
    { offset: 0.36, translate: '0 -6px', easing: 'ease-in' },
    { offset: 0.6, rotate: `${angle + turn * 0.9}deg`, easing: 'ease-out' },
    { offset: 0.72, rotate: `${landing + 8}deg`, translate: '0 0', easing: 'ease-out' },
    { offset: 0.85, rotate: `${landing - 3}deg`, translate: '0 -1.5px', easing: 'ease-in-out' },
    { offset: 1, rotate: `${landing}deg`, translate: '0 0' },
  ], { duration: turn * 1.65 })

  // При частых кликах не теряем кадр между замером угла и стартом нового броска.
  roll.startTime = document.timeline.currentTime

  setTimeout(() => {
    if (icon.isConnected) face.value = 1 + Math.floor(Math.random() * 6)
  }, 150)
}

onDeactivated(() => roll?.cancel())
</script>

<style scoped lang="scss">
.shuffle {
  display: flex;
  align-items: center;
  margin-left: auto;
  white-space: nowrap;
  gap: 5px;
  height: 30px;
  padding: 0 8px;
  border-radius: 5px;
  background: var(--raccoon-surface);
  color: var(--raccoon-text);
  font-size: 14px;
  transition: background 0.15s;
  &:disabled { cursor: default; opacity: 0.4; }
  @media (hover: hover) and (pointer: fine) {
    &:enabled:hover { background: var(--raccoon-surface-hover); }
  }

  @media (max-width: 600px) {
    padding: 0 6px;
    .label { display: none; }
  }
}

.dice {
  display: flex;
  opacity: 0.7;

  svg { width: 18px; height: 18px; }
}
</style>
