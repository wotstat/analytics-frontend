<template>
  <ModalWindow
    :display="visible"
    :title="reportTitle"
    :hide-close-button="!finished"
    class="install-popup"
    :class="{ compact: !showReport }"
    @close="onClose"
    @after-close="emit('close')">
    <img :src="Tada1Src" class="fetch-only">
    <img :src="Tada2Src" class="fetch-only">

    <div v-if="progress" class="progress">
      <h1>{{ installing ? 'Устанавливаю модификации' : 'Загружаю модификации' }}</h1>
      <div class="track">
        <div
          :key="status.type"
          ref="bar"
          class="bar"
          :style="{ '--progress': `${(progress.index + 1) / progress.total * 100}%` }"></div>
        <strong>{{ progress.index + 1 }}/{{ progress.total }}</strong>
      </div>
      <p>{{ progress.mod }}</p>
    </div>

    <InstallReport v-else-if="showReport" :mods-path :failures />

    <div v-else-if="finished" class="done">
      <h1>Готово!</h1>
      <p>Модификации успешно установлены.</p>
      <img :src="Tada1Src" class="tada tada-1" draggable="false" @click="tada1Effect">
      <img :src="Tada2Src" class="tada tada-2" draggable="false" @click="tada2Effect">
    </div>

    <div v-if="!showReport" class="full">
      <Confetti ref="confetti" />
    </div>
  </ModalWindow>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import type { GameVendor } from '@/shared/game/domain/wot'
import ModalWindow from '@/shared/ui/modalWindow/ModalWindow.vue'
import { download, type DownloadedMod } from '../utils/downloader'
import { ModVerificationError } from '../utils/installer'
import InstallReport, { type InstallFailure } from './InstallReport.vue'
import Tada1Src from '../assets/tada-1.webp'
import Tada2Src from '../assets/tada-2.webp'

const Confetti = defineAsyncComponent(() => import('@/pages/install/components/Confetti.vue'))
const confetti = useTemplateRef<InstanceType<typeof Confetti>>('confetti')
const bar = useTemplateRef<HTMLDivElement>('bar')

const props = defineProps<{
  mods: string[]
  modsPath?: string
  vendor: GameVendor
  installMod: (mod: DownloadedMod) => Promise<void>
}>()

const emit = defineEmits<{ close: [] }>()

const visible = ref(false)
const finished = ref(false)
const installing = ref<{ index: number, total: number, mod: string }>()
const installed = ref(0)
const failures = ref<InstallFailure[]>([])

const { status, abortController } = download(props.mods, props.vendor, (tag, file, error) => {
  console.warn('Не удалось загрузить мод', tag, error)
  if (file) failures.value.push({ tag, filename: file.filename, url: file.url, reason: 'download' })
  else failures.value.push({ tag, reason: 'missing' })
})

const progress = computed(() => status.value.type === 'downloading' ? status.value : installing.value)
const showReport = computed(() => finished.value && failures.value.length > 0)
const reportTitle = computed(() => {
  if (!showReport.value) return ''
  if (!installed.value) return failures.value.length === 1 ? 'Мод не установился' : 'Моды не установились'
  const total = installed.value + failures.value.length
  return `${installed.value === 1 ? 'Установлен' : 'Установлено'} ${installed.value} из ${total} модов`
})

const showTimer = setTimeout(() => visible.value = true, 100)

function installFailureReason(error: unknown) {
  if (error instanceof ModVerificationError) return 'verification'
  if (error instanceof DOMException) return 'browser'
  return 'install'
}

watch(status, async state => {
  if (state.type !== 'done') return
  clearTimeout(showTimer)
  visible.value = true

  for (const [index, mod] of state.mods.entries()) {
    if (abortController.signal.aborted) return
    installing.value = { index, total: state.mods.length, mod: mod.filename }

    try {
      await props.installMod(mod)
      installed.value++
    } catch (error) {
      console.warn('Не удалось установить мод', mod.tag, error)
      const cause = error instanceof AggregateError ? error.errors[0] : error
      failures.value.push({
        tag: mod.tag,
        filename: mod.filename,
        url: mod.url,
        reason: installFailureReason(cause),
        checkFile: error instanceof AggregateError
      })
    }
  }

  if (installing.value) await waitForProgress()
  if (abortController.signal.aborted) return

  installing.value = undefined
  finished.value = true
  if (!failures.value.length) effect()
}, { immediate: true })

async function waitForProgress() {
  await nextTick()
  const animations = bar.value?.getAnimations()
  if (!animations?.length) return
  await Promise.allSettled(animations.map(animation => animation.finished))
  await new Promise(resolve => setTimeout(resolve, 100))
}

function onClose() {
  if (installing.value) return
  if (!finished.value) abortController.abort()
  visible.value = false
}

onUnmounted(() => {
  clearTimeout(showTimer)
  abortController.abort()
})

function effect() {
  setTimeout(() => {
    tada1Effect()
    tada2Effect()
  }, 150)
}

function tada1Effect() {
  if (!confetti.value) return
  if (!confetti.value.start) return

  confetti.value.start({
    particleCount: 100,
    spread: 170,
    angle: 130,
    decay: 0.92,
    startVelocity: 20,
    origin: { y: 0.39, x: 0.89 },

    colors: ['#df2b44', '#df2b44', '#74ac4e', '#fecd4d', '#ab8edc']
  })
}


function tada2Effect() {
  if (!confetti.value) return
  if (!confetti.value.start) return

  confetti.value.start({
    particleCount: 100,
    spread: 180,
    angle: 50,
    decay: 0.92,
    startVelocity: 20,
    origin: { y: 0.6, x: 0.1 },
    colors: ['#fec204', '#fec204', '#f54336', '#f48fb2', '#fa9000', '#06aaf1', '#f29200']
  })
}

</script>

<style lang="scss" scoped>
:global(.install-popup.modal-window > .modal) {
  position: relative;
  height: auto;
  width: 540px;
  overflow: hidden;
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

.full {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.progress,
.done {
  display: grid;
  align-content: center;
  min-height: 100%;
  box-sizing: border-box;
  text-align: center;
}

.progress {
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

.done {
  position: relative;
  padding: 0 min(80px, 18vw);

  h1 {
    font-size: 2.5rem;
    margin: 0 0 20px;
  }

  .tada {
    z-index: 50;
    position: absolute;
    width: min(75px, 16vw);
    user-select: none;
    transition: transform 0.3s ease-in-out;
    animation: scale-easeOutElastic 1.5s linear;

    @keyframes scale-easeOutElastic {
      0% {
        transform: scale(0);
        opacity: 0;
      }

      16% {
        transform: scale(1.32);
      }

      28% {
        transform: scale(0.87);
        opacity: 1;
      }

      44% {
        transform: scale(1.05);
      }

      59% {
        transform: scale(0.98);
      }

      73% {
        transform: scale(1.01);
      }

      88% {
        transform: scale(1);
      }

      100% {
        transform: scale(1);
      }

    }

    &:hover {
      transform: scale(1.1);
    }

    &:active {
      transition: transform 0.1s ease-in-out;
      transform: scale(0.9);
    }
  }

  .tada-1 {
    top: 20px;
    right: 5px;
  }

  .tada-2 {
    top: 60px;
    left: 5px;
  }

}
</style>
