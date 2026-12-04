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
        <span class="lit">{{ digit }}</span>
      </span>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ count: number }>()

const digits = computed(() => String(props.count).padStart(6))
</script>

<style scoped lang="scss">
@font-face {
  font-family: 'Matras Counter';
  src: url('./counter-digits.woff2') format('woff2');
  font-display: block;
}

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
    gap: 6%;
    container-type: inline-size;
  }

  .digit {
    position: relative;
    flex: 1;
    min-width: 0;
    font: 19cqw/1 'Matras Counter', monospace;
    text-align: center;
    color: #573928;

    &:nth-child(3) {
      margin-right: 7%;
    }

    &::before {
      content: '8';
    }

    .lit {
      position: absolute;
      inset: 0;
      color: #ffba67;
      text-shadow: 0px 0 2px rgb(255 128 29 / 65%);

    }
  }
}
</style>
