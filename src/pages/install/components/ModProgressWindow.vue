<template>
  <ModalWindow
    :display="visible"
    :title="reportTitle"
    :hide-close-button="!finished"
    class="install-popup"
    :class="{ compact: !reportTitle }"
    @close="emit('close')"
    @after-close="emit('after-close')">
    <div v-if="progress" class="progress">
      <h1>{{ installing ? 'Устанавливаю модификации' : 'Загружаю модификации' }}</h1>
      <div class="track">
        <div
          :key="installing ? 'install' : 'download'"
          ref="bar"
          class="bar"
          :style="{ '--progress': `${(progress.index + 1) / progress.total * 100}%` }"></div>
        <strong>{{ progress.index + 1 }}/{{ progress.total }}</strong>
      </div>
      <p>{{ progress.mod }}</p>
    </div>

    <slot />
  </ModalWindow>
</template>

<script setup lang="ts">
import { nextTick, useTemplateRef } from 'vue'
import ModalWindow from '@/shared/ui/modalWindow/ModalWindow.vue'

defineProps<{
  visible: boolean
  reportTitle: string
  finished: boolean
  installing?: boolean
  progress?: { index: number, total: number, mod: string }
}>()

const emit = defineEmits<{ close: [], 'after-close': [] }>()
const bar = useTemplateRef<HTMLDivElement>('bar')

async function waitForProgress() {
  await nextTick()
  const animations = bar.value?.getAnimations()
  if (!animations?.length) return
  await Promise.allSettled(animations.map(animation => animation.finished))
  await new Promise(resolve => setTimeout(resolve, 100))
}

defineExpose({ waitForProgress })
</script>

<style lang="scss" scoped>
:global(.install-popup.modal-window > .modal) {
  position: relative;
  height: auto;
  width: 540px;
}

:global(.install-popup.modal-window:not(.compact) > .modal > header .title-line h1) {
  font-size: clamp(18px, 5.5vw, 22px);
}

:global(.install-popup.compact.modal-window > .modal) {
  height: 190px;
}

:global(.install-popup.compact.modal-window > .modal > header) {
  position: absolute;
  top: 4px;
  right: 4px;
  z-index: 51;
}

:global(.install-popup.compact.modal-window > .modal > main) {
  margin: 0;
  padding: 19px;
  overflow-y: auto;
  scrollbar-gutter: auto;
}

.progress {
  display: grid;
  align-content: center;
  min-height: 100%;
  box-sizing: border-box;
  text-align: center;
  overflow-wrap: anywhere;

  h1 {
    font-size: 1.5rem;
    margin: 0 0 20px;
  }

  .track {
    position: relative;
    line-height: 25px;
    background: #4a4a4a;
    border-radius: 4px;
    overflow: hidden;
    color: white;
  }

  .bar {
    position: absolute;
    inset: 0 auto 0 0;
    width: var(--progress);
    background: linear-gradient(0deg, #ff3c00, #ff651d);
    transition: width 0.3s ease-in-out;

    @starting-style {
      width: 0;
    }
  }

  strong {
    position: relative;
  }

  p {
    margin-top: 5px;
    color: #a3a3a3;
  }
}
</style>
