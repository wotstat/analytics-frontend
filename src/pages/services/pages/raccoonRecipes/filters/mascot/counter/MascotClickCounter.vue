<template>
  <span class="click-counter">
    <img
      src="./counter-frame.webp"
      class="frame"
      width="432"
      height="125"
      alt=""
      draggable="false">
    <span class="digits">
      <span v-for="(digit, index) in digits" :key="index" class="digit">
        <span v-for="(segment, segmentIndex) in segments"
          :key="segment"
          class="segment"
          :class="[segment, { lit: digitSegments[digit]?.includes(segmentIndex) }]" />
      </span>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ count: number }>()

const segments = ['top', 'upper-right', 'lower-right', 'bottom', 'lower-left', 'upper-left', 'middle']
const digitSegments: Record<string, number[]> = {
  0: [0, 1, 2, 3, 4, 5],
  1: [1, 2],
  2: [0, 1, 3, 4, 6],
  3: [0, 1, 2, 3, 6],
  4: [1, 2, 5, 6],
  5: [0, 2, 3, 5, 6],
  6: [0, 2, 3, 4, 5, 6],
  7: [0, 1, 2],
  8: [0, 1, 2, 3, 4, 5, 6],
  9: [0, 1, 2, 3, 5, 6],
}
const digits = computed(() => String(props.count).padStart(6))
</script>

<style scoped lang="scss">
.click-counter {
  filter: drop-shadow(0 1px 3px #241003c6);

  .frame {
    display: block;
    width: 100%;
    height: auto;
  }

  .digits {
    position: absolute;
    inset: 29% 21% 33%;
    display: flex;
    gap: 5%;
  }

  .digit {
    position: relative;
    flex: 1;

    &:nth-child(3) {
      margin-right: 4%;
    }
  }

  .segment {
    position: absolute;
    color: #573928;

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      background: currentColor;
    }

    &.lit {
      color: #ffba67;
      filter: drop-shadow(0 0 1px #ff8e367a);
    }

    &.top,
    &.middle,
    &.bottom {
      left: 13%;
      width: 74%;
      height: 15%;

      &::before {
        clip-path: polygon(13% 0, 87% 0, 100% 50%, 87% 100%, 13% 100%, 0 50%);
      }
    }

    &.upper-left,
    &.upper-right,
    &.lower-left,
    &.lower-right {
      width: 24%;
      height: 40%;

      &::before {
        clip-path: polygon(50% 0, 100% 15%, 100% 85%, 50% 100%, 0 85%, 0 15%);
      }
    }

    &.top {
      top: 0;
    }

    &.middle {
      top: 42.5%;
    }

    &.bottom {
      bottom: 0;
    }

    &.upper-left,
    &.upper-right {
      top: 7%;
    }

    &.lower-left,
    &.lower-right {
      bottom: 7%;
    }

    &.upper-left,
    &.lower-left {
      left: 0;
    }

    &.upper-right,
    &.lower-right {
      right: 0;
    }
  }
}
</style>
